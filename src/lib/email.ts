import "server-only";

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Same key within 24 hours means Resend sends at most once. */
  idempotencyKey?: string;
};

const RESEND_ENDPOINT = "https://api.resend.com/emails";
/** Resend's shared test sender; only delivers to the Resend account's own address. */
const DEFAULT_FROM = "To-Do <onboarding@resend.dev>";

/** True when an email provider is configured for this deployment. */
export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

/**
 * Sends one email through Resend's REST API. A small wrapper so the provider
 * can be swapped (e.g. for SMTP) without touching the reminder logic.
 * Throws if the provider rejects the message.
 */
export async function sendEmail(email: OutgoingEmail): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not set.");

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "User-Agent": "atf-todo-app/1.0",
      ...(email.idempotencyKey && { "Idempotency-Key": email.idempotencyKey }),
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || DEFAULT_FROM,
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
