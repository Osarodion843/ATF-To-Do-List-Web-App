import { createHash, timingSafeEqual } from "node:crypto";
import { emailConfigured } from "@/lib/email";
import { createReminderServices } from "@/lib/reminder-services";
import { parseLeadHours, runReminders } from "@/lib/reminders";

/** Hashing both sides gives equal-length buffers for a constant-time compare. */
function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  const given = request.headers.get("authorization") ?? "";
  return timingSafeEqual(digest(given), digest(`Bearer ${secret}`));
}

/**
 * Sends due-soon reminder emails. Called every 15 minutes by a scheduled
 * GitHub Actions workflow with `Authorization: Bearer <CRON_SECRET>`.
 * The response holds counts only, never personal data.
 */
export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!emailConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return Response.json(
      { error: "Reminders are not configured on this deployment." },
      { status: 503 },
    );
  }

  const summary = await runReminders(createReminderServices(), {
    now: Date.now(),
    leadHours: parseLeadHours(process.env.REMINDER_LEAD_HOURS),
    appUrl: new URL(request.url).origin,
    timeZone: process.env.REMINDER_TIME_ZONE || "Africa/Lagos",
  });
  return Response.json(summary);
}
