import { createHash } from "node:crypto";

/**
 * Email reminders for items that are due soon (PRD 7.3). This module is pure
 * logic: the database and the email provider are passed in, so the job can be
 * unit-tested with a fake clock and fake services.
 */

export const DEFAULT_LEAD_HOURS = 3;
const HOUR_MS = 60 * 60 * 1000;
/** Items overdue for longer than this are not reminded about any more. */
const OVERDUE_GRACE_MS = 24 * HOUR_MS;

export type ReminderItem = {
  id: string;
  text: string;
  due_at: string;
  user_id: string;
  list_id: string;
  list_name: string;
};

/** REMINDER_LEAD_HOURS as a number of hours (1 to 48), else the default. */
export function parseLeadHours(value: string | undefined): number {
  const hours = Number(value);
  return Number.isInteger(hours) && hours >= 1 && hours <= 48
    ? hours
    : DEFAULT_LEAD_HOURS;
}

/** Due between 24 hours ago and `leadHours` from now. */
export function reminderWindow(now: number, leadHours: number) {
  return {
    from: new Date(now - OVERDUE_GRACE_MS).toISOString(),
    to: new Date(now + leadHours * HOUR_MS).toISOString(),
  };
}

export function groupByUser(
  items: ReminderItem[],
): Map<string, ReminderItem[]> {
  const groups = new Map<string, ReminderItem[]>();
  for (const item of items) {
    groups.set(item.user_id, [...(groups.get(item.user_id) ?? []), item]);
  }
  return groups;
}

/** Same user and items always give the same key, so a retry never sends twice. */
export function idempotencyKey(userId: string, items: ReminderItem[]): string {
  const ids = items.map((item) => item.id).sort();
  return createHash("sha256")
    .update(`${userId}:${ids.join(",")}`)
    .digest("hex");
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export type ReminderEmail = { subject: string; text: string; html: string };

/** One email per user listing all their items, with due times in `timeZone`. */
export function buildReminderEmail(
  items: ReminderItem[],
  options: { now: number; appUrl: string; timeZone: string },
): ReminderEmail {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: options.timeZone,
    timeZoneName: "short",
  });
  const lines = items.map((item) => {
    const due = formatter.format(new Date(item.due_at));
    const overdue = Date.parse(item.due_at) < options.now;
    return {
      item,
      label: `${overdue ? "Overdue since" : "Due"} ${due}`,
      url: `${options.appUrl}/lists/${item.list_id}`,
    };
  });

  const subject =
    items.length === 1
      ? `Reminder: "${items[0].text.slice(0, 60)}" is due soon`
      : `Reminder: ${items.length} to-do items are due soon`;

  const text = [
    "These open items on your to-do lists are due soon:",
    "",
    ...lines.map(
      ({ item, label, url }) =>
        `- ${item.text} (${item.list_name}): ${label}\n  ${url}`,
    ),
    "",
    "Tick them off when they're done. You get one reminder per item.",
  ].join("\n");

  const html = `<p>These open items on your to-do lists are due soon:</p>
<ul>${lines
    .map(
      ({ item, label, url }) =>
        `<li><a href="${escapeHtml(url)}">${escapeHtml(item.text)}</a> (${escapeHtml(item.list_name)})<br>${escapeHtml(label)}</li>`,
    )
    .join("")}</ul>
<p>Tick them off when they're done. You get one reminder per item.</p>`;

  return { subject, text, html };
}

/** What the job needs from the outside world. */
export type ReminderServices = {
  findDue(window: { from: string; to: string }): Promise<ReminderItem[]>;
  emailFor(userId: string): Promise<string | null>;
  send(
    email: ReminderEmail & { to: string; idempotencyKey: string },
  ): Promise<void>;
  markSent(itemIds: string[], sentAt: string): Promise<void>;
};

export type ReminderSummary = {
  items: number;
  users: number;
  sent: number;
  /** Addresses that can never receive mail (reserved test domains). */
  skipped: number;
  failed: number;
};

// RFC 2606 / RFC 6761 names that never receive mail; used by automated tests.
const RESERVED_DOMAINS = ["example.com", "example.net", "example.org"];
const RESERVED_SUFFIXES = [".example", ".test", ".invalid", ".localhost"];

/** False for addresses on reserved test domains, which can never receive mail. */
export function isDeliverable(email: string): boolean {
  const domain = email.split("@").pop()?.toLowerCase() ?? "";
  return (
    !RESERVED_DOMAINS.includes(domain) &&
    !RESERVED_SUFFIXES.some((suffix) => domain.endsWith(suffix))
  );
}

/**
 * Sends one email per user for their open, unreminded items in the window,
 * then marks exactly those items as reminded. A failed send leaves its items
 * unmarked so the next run retries them, and does not stop other users.
 */
export async function runReminders(
  services: ReminderServices,
  options: { now: number; leadHours: number; appUrl: string; timeZone: string },
): Promise<ReminderSummary> {
  const due = await services.findDue(
    reminderWindow(options.now, options.leadHours),
  );
  const groups = groupByUser(due);
  const summary: ReminderSummary = {
    items: due.length,
    users: groups.size,
    sent: 0,
    skipped: 0,
    failed: 0,
  };

  for (const [userId, items] of groups) {
    try {
      const to = await services.emailFor(userId);
      if (!to) throw new Error("User has no email address.");
      const sentAt = new Date(options.now).toISOString();
      const itemIds = items.map((item) => item.id);
      if (!isDeliverable(to)) {
        // Nothing can ever be delivered; mark them so they are not retried.
        await services.markSent(itemIds, sentAt);
        summary.skipped++;
        continue;
      }
      await services.send({
        ...buildReminderEmail(items, options),
        to,
        idempotencyKey: idempotencyKey(userId, items),
      });
      await services.markSent(itemIds, sentAt);
      summary.sent++;
    } catch (error) {
      summary.failed++;
      console.error(
        "Reminder email failed:",
        error instanceof Error ? error.message : error,
      );
    }
  }
  return summary;
}
