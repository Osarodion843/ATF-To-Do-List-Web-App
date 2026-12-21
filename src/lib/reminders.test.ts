import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildReminderEmail,
  DEFAULT_LEAD_HOURS,
  escapeHtml,
  groupByUser,
  idempotencyKey,
  isDeliverable,
  parseLeadHours,
  reminderWindow,
  runReminders,
  type ReminderItem,
  type ReminderServices,
} from "./reminders";

// A fixed clock: Monday 21 Dec 2026, 12:00 UTC (13:00 in Lagos).
const NOW = Date.parse("2026-12-21T12:00:00.000Z");
const OPTIONS = {
  now: NOW,
  leadHours: 3,
  appUrl: "https://todo.test",
  timeZone: "Africa/Lagos",
};

function item(overrides: Partial<ReminderItem> = {}): ReminderItem {
  return {
    id: "item-1",
    text: "Pay rent",
    due_at: "2026-12-21T14:00:00.000Z",
    user_id: "user-a",
    list_id: "list-1",
    list_name: "Home",
    ...overrides,
  };
}

/** Fake services that record what the job does. */
function fakeServices(due: ReminderItem[], failFor: string[] = []) {
  const sent: { to: string; subject: string; idempotencyKey: string }[] = [];
  const marked: string[][] = [];
  let lastWindow: { from: string; to: string } | undefined;
  const services: ReminderServices = {
    findDue: async (window) => {
      lastWindow = window;
      return due;
    },
    emailFor: async (userId) => `${userId}@gmail.com`,
    send: async (email) => {
      if (failFor.some((user) => email.to.startsWith(user))) {
        throw new Error("provider down");
      }
      sent.push(email);
    },
    markSent: async (ids) => {
      marked.push(ids);
    },
  };
  return { services, sent, marked, window: () => lastWindow };
}

afterEach(() => vi.restoreAllMocks());

describe("parseLeadHours", () => {
  it.each([
    ["3", 3],
    ["12", 12],
    [undefined, DEFAULT_LEAD_HOURS],
    ["0", DEFAULT_LEAD_HOURS],
    ["2.5", DEFAULT_LEAD_HOURS],
    ["lots", DEFAULT_LEAD_HOURS],
    ["49", DEFAULT_LEAD_HOURS],
  ])("%j gives %d", (value, expected) => {
    expect(parseLeadHours(value)).toBe(expected);
  });
});

describe("reminderWindow", () => {
  it("covers 24 hours overdue up to the lead time ahead", () => {
    expect(reminderWindow(NOW, 3)).toEqual({
      from: "2026-12-20T12:00:00.000Z",
      to: "2026-12-21T15:00:00.000Z",
    });
  });
});

describe("groupByUser", () => {
  it("puts each user's items together", () => {
    const groups = groupByUser([
      item({ id: "1", user_id: "a" }),
      item({ id: "2", user_id: "b" }),
      item({ id: "3", user_id: "a" }),
    ]);
    expect([...groups.keys()]).toEqual(["a", "b"]);
    expect(groups.get("a")?.map((i) => i.id)).toEqual(["1", "3"]);
  });
});

describe("idempotencyKey", () => {
  it("is stable regardless of item order and differs per item set", () => {
    const one = [item({ id: "x" }), item({ id: "y" })];
    expect(idempotencyKey("u", one)).toBe(
      idempotencyKey("u", [...one].reverse()),
    );
    expect(idempotencyKey("u", one)).not.toBe(
      idempotencyKey("u", [item({ id: "x" })]),
    );
  });
});

describe("buildReminderEmail", () => {
  it("names a single item in the subject and shows Lagos time", () => {
    const email = buildReminderEmail([item()], OPTIONS);
    expect(email.subject).toBe('Reminder: "Pay rent" is due soon');
    expect(email.text).toContain("Pay rent (Home): Due Mon 21 Dec, 15:00");
    expect(email.text).toContain("https://todo.test/lists/list-1");
  });

  it("counts several items and marks overdue ones", () => {
    const email = buildReminderEmail(
      [
        item(),
        item({
          id: "2",
          text: "Call bank",
          due_at: "2026-12-21T09:00:00.000Z",
        }),
      ],
      OPTIONS,
    );
    expect(email.subject).toBe("Reminder: 2 to-do items are due soon");
    expect(email.text).toContain(
      "Call bank (Home): Overdue since Mon 21 Dec, 10:00",
    );
  });

  it("escapes item text in the HTML version", () => {
    const email = buildReminderEmail(
      [item({ text: '<script>alert("x")</script>' })],
      OPTIONS,
    );
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
  });
});

describe("escapeHtml", () => {
  it("escapes the five special characters", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;",
    );
  });
});

describe("runReminders", () => {
  it("sends one email per user and marks exactly their items", async () => {
    const fake = fakeServices([
      item({ id: "1", user_id: "a" }),
      item({ id: "2", user_id: "a" }),
      item({ id: "3", user_id: "b" }),
    ]);
    const summary = await runReminders(fake.services, OPTIONS);

    expect(summary).toEqual({
      items: 3,
      users: 2,
      sent: 2,
      skipped: 0,
      failed: 0,
    });
    expect(fake.sent.map((e) => e.to)).toEqual(["a@gmail.com", "b@gmail.com"]);
    expect(fake.marked).toEqual([["1", "2"], ["3"]]);
    expect(fake.window()).toEqual(reminderWindow(NOW, 3));
  });

  it("leaves a failed user's items unmarked and carries on", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fake = fakeServices(
      [item({ id: "1", user_id: "a" }), item({ id: "2", user_id: "b" })],
      ["a"],
    );
    const summary = await runReminders(fake.services, OPTIONS);

    expect(summary).toEqual({
      items: 2,
      users: 2,
      sent: 1,
      skipped: 0,
      failed: 1,
    });
    expect(fake.marked).toEqual([["2"]]);
  });

  it("does nothing when no items are due", async () => {
    const fake = fakeServices([]);
    expect(await runReminders(fake.services, OPTIONS)).toEqual({
      items: 0,
      users: 0,
      sent: 0,
      skipped: 0,
      failed: 0,
    });
    expect(fake.sent).toEqual([]);
  });
});

describe("isDeliverable", () => {
  it.each(["someone@gmail.com", "me@unilag.edu.ng", "a@sub.example.co"])(
    "allows %s",
    (email) => {
      expect(isDeliverable(email)).toBe(true);
    },
  );

  it.each([
    "e2e-test-1@example.com",
    "x@EXAMPLE.org",
    "x@mail.test",
    "x@nowhere.invalid",
    "x@host.localhost",
  ])("rejects reserved test address %s", (email) => {
    expect(isDeliverable(email)).toBe(false);
  });
});

describe("runReminders with test addresses", () => {
  it("skips reserved test domains without sending, and marks their items", async () => {
    const fake = fakeServices([item({ id: "t1", user_id: "tester" })]);
    fake.services.emailFor = async () => "e2e-test-1@example.com";
    const summary = await runReminders(fake.services, OPTIONS);

    expect(summary).toEqual({
      items: 1,
      users: 1,
      sent: 0,
      skipped: 1,
      failed: 0,
    });
    expect(fake.sent).toEqual([]);
    expect(fake.marked).toEqual([["t1"]]);
  });
});
