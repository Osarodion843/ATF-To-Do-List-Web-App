import "server-only";
import nodemailer from "nodemailer";

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Lets a provider that supports it (Resend) drop a duplicate send. */
  idempotencyKey?: string;
};

type Provider = "gmail" | "resend";

/**
 * Gmail (SMTP with an app password) is preferred: it can deliver to anyone.
 * Resend's shared test sender only delivers to the Resend account's own
 * address, so it is a fallback. Duplicate sends are prevented upstream by
 * reminder_sent_at either way.
 */
function provider(): Provider | null {
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) return "gmail";
  if (process.env.RESEND_API_KEY) return "resend";
  return null;
}

/** True when an email provider is configured for this deployment. */
export function emailConfigured(): boolean {
  return provider() !== null;
}

/** Sends one email with whichever provider is configured. Throws on failure. */
export async function sendEmail(email: OutgoingEmail): Promise<void> {
  switch (provider()) {
    case "gmail":
      return sendWithGmail(email);
    case "resend":
      return sendWithResend(email);
    default:
      throw new Error("No email provider is configured.");
  }
}

async function sendWithGmail(email: OutgoingEmail): Promise<void> {
  const user = process.env.GMAIL_USER ?? "";
  // Google shows app passwords in groups of four; spaces are not part of it.
  const pass = (process.env.GMAIL_APP_PASSWORD ?? "").replaceAll(" ", "");
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  // Gmail only sends as the signed-in account, so the address is fixed.
  await transport.sendMail({
    from: { name: "To-Do reminders", address: user },
    to: email.to,
    subject: email.subject,
    text: email.text,
    html: email.html,
  });
}

const RESEND_ENDPOINT = "https://api.resend.com/emails";
/** Resend's shared test sender; only delivers to the Resend account's own address. */
const RESEND_DEFAULT_FROM = "To-Do <onboarding@resend.dev>";

async function sendWithResend(email: OutgoingEmail): Promise<void> {
  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "User-Agent": "atf-todo-app/1.0",
      ...(email.idempotencyKey && { "Idempotency-Key": email.idempotencyKey }),
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || RESEND_DEFAULT_FROM,
      to: email.to,
      subject: email.subject,
      html: email.html,
      text: email.text,
    }),
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`Resend responded ${response.status}: ${detail}`);
  }
}
