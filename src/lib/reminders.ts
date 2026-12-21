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

/** A browser push subscription to notify. */
export type PushTarget = { endpoint: string; p256dh: string; auth: string };

export type ReminderPush = {
  title: string;
  body: string;
  url: string;
  tag: string;
};

/** One short notification per user, opening the list when tapped. */
export function buildReminderPush(
  items: ReminderItem[],
  options: { now: number; timeZone: string },
): ReminderPush {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: options.timeZone,
  });
  const listIds = new Set(items.map((item) => item.list_id));
  const url = listIds.size === 1 ? `/lists/${items[0].list_id}` : "/lists";
  const tag = `reminder-${idempotencyKey(items[0].user_id, items).slice(0, 16)}`;

  if (items.length === 1) {
    const [item] = items;
    const due = formatter.format(new Date(item.due_at));
    const overdue = Date.parse(item.due_at) < options.now;
    return {
      title: overdue ? "Overdue" : "Due soon",
      body: `${item.text.slice(0, 120)} (${item.list_name}): ${overdue ? "was due" : "due"} ${due}`,
      url,
      tag,
    };
  }
  const names = items.slice(0, 2).map((item) => item.text.slice(0, 40));
  const more = items.length > 2 ? ` and ${items.length - 2} more` : "";
  return {
    title: `${items.length} items due soon`,
    body: `${names.join(", ")}${more}`,
    url,
    tag,
  };
}

/** What the job needs from the outside world. */
export type ReminderServices = {
  findDue(window: { from: string; to: string }): Promise<ReminderItem[]>;
  emailFor(userId: string): Promise<string | null>;
  send(
    email: ReminderEmail & { to: string; idempotencyKey: string },
  ): Promise<void>;
  devicesFor(userId: string): Promise<PushTarget[]>;
  /** "gone" when the browser has revoked the subscription. Throws on other failures. */
  push(
    target: PushTarget,
    notification: ReminderPush,
  ): Promise<"delivered" | "gone">;
  removeDevice(endpoint: string): Promise<void>;
  markSent(itemIds: string[], sentAt: string): Promise<void>;
};

export type ReminderSummary = {
  items: number;
  users: number;
  /** Users reached by email, a device notification, or both. */
  sent: number;
  /** Device notifications delivered. */
  pushed: number;
  /** Users with no way to be reached (test address and no devices). */
  skipped: number;
  /** Users for whom every attempt failed; retried on the next run. */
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

function logFailure(channel: string, error: unknown) {
  console.error(
    `Reminder ${channel} failed:`,
    error instanceof Error ? error.message : error,
  );
}

/**
 * For each user with open, unreminded items in the window: one email, plus a
 * notification on each of their devices. If either reaches them, the items
 * are marked as reminded and never sent again. If every attempt fails they
 * stay unmarked, so the next run retries. Revoked devices are removed.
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
    pushed: 0,
    skipped: 0,
    failed: 0,
  };
  const sentAt = new Date(options.now).toISOString();

  for (const [userId, items] of groups) {
    let attempts = 0;
    let reached = false;

    try {
      const to = await services.emailFor(userId);
      if (to && isDeliverable(to)) {
        attempts++;
        await services.send({
          ...buildReminderEmail(items, options),
          to,
          idempotencyKey: idempotencyKey(userId, items),
        });
        reached = true;
      }
    } catch (error) {
      logFailure("email", error);
    }

    try {
      const notification = buildReminderPush(items, options);
      for (const device of await services.devicesFor(userId)) {
        attempts++;
        try {
          const result = await services.push(device, notification);
          if (result === "gone") {
            await services.removeDevice(device.endpoint);
          } else {
            summary.pushed++;
            reached = true;
          }
        } catch (error) {
          logFailure("notification", error);
        }
      }
    } catch (error) {
      logFailure("device lookup", error);
    }

    try {
      if (reached || attempts === 0) {
        // Reached, or there is no way to reach them: don't retry either way.
        await services.markSent(
          items.map((item) => item.id),
          sentAt,
        );
        if (reached) summary.sent++;
        else summary.skipped++;
      } else {
        summary.failed++;
      }
    } catch (error) {
      summary.failed++;
      logFailure("bookkeeping", error);
    }
  }
  return summary;
}
