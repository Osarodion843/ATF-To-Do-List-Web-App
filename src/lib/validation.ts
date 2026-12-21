import { z } from "zod";

// Supabase Auth (bcrypt) ignores anything past 72 bytes, so cap it.
const PASSWORD_MAX = 72;

const email = z
  .string()
  .trim()
  .min(1, { error: "Enter your email" })
  .pipe(z.email({ error: "Enter a valid email address" }));

// Passwords are never trimmed: spaces are valid characters.
export const logInSchema = z.object({
  email,
  password: z.string().min(1, { error: "Enter your password" }),
});

export const signUpSchema = z.object({
  email,
  password: z
    .string()
    .min(1, { error: "Enter your password" })
    .min(8, { error: "Use at least 8 characters" })
    .max(PASSWORD_MAX, { error: `Use at most ${PASSWORD_MAX} characters` }),
});

export const listNameSchema = z
  .string()
  .trim()
  .min(1, { error: "Enter a list name" })
  .max(100, { error: "Keep the name to 100 characters or fewer" });

export const itemTextSchema = z
  .string()
  .trim()
  .min(1, { error: "Enter some text" })
  .max(500, { error: "Keep it to 500 characters or fewer" });

const DUE_YEAR_MIN = 2000;
const DUE_YEAR_MAX = 2100;

/**
 * An optional due date: "" clears it (null), otherwise a UTC ISO timestamp.
 * The browser converts the user's local date and time to UTC before sending.
 */
export const dueAtSchema = z.union([
  z.literal("").transform(() => null),
  z.iso.datetime({ error: "Enter a valid date and time" }).refine(
    (value) => {
      const year = new Date(value).getUTCFullYear();
      return year >= DUE_YEAR_MIN && year <= DUE_YEAR_MAX;
    },
    { error: "Choose a date between 2000 and 2100" },
  ),
]);

const base64Url = /^[A-Za-z0-9_-]+=*$/;

/** A browser push subscription, as PushSubscription.toJSON() produces it. */
export const pushSubscriptionSchema = z.object({
  endpoint: z
    .url({ protocol: /^https$/, error: "Invalid push endpoint" })
    .max(1000),
  keys: z.object({
    p256dh: z.string().min(1).max(200).regex(base64Url),
    auth: z.string().min(1).max(100).regex(base64Url),
  }),
});

export type LogInInput = z.infer<typeof logInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
