import type { ActionState } from "@/lib/types";

/** How due dates read everywhere, e.g. "Mon, 21 Dec, 14:00" in the user's locale. */
export const DUE_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
};

/** Formats a UTC timestamp in the runtime's locale and time zone. */
export function formatDue(iso: string): string {
  return new Date(iso).toLocaleString(undefined, DUE_FORMAT);
}

/** Open, has a due date, and that moment has passed. */
export function isOverdue(
  item: { done: boolean; due_at: string | null },
  now: number,
): boolean {
  return !item.done && item.due_at !== null && Date.parse(item.due_at) < now;
}

/** A UTC timestamp as the "YYYY-MM-DDTHH:mm" a datetime-local input expects, in local time. */
export function toLocalInputValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Name of the datetime-local input; the browser's local wall-clock time. */
export const DUE_LOCAL_FIELD = "dueLocal";

type FormAction = (
  prev: ActionState,
  formData: FormData,
) => Promise<ActionState>;

/**
 * Wraps a server action so the local due date typed by the user is sent as a
 * UTC timestamp ("dueAt"). Only the browser knows the user's time zone.
 */
export function withDueAt(action: FormAction): FormAction {
  return (prev, formData) => {
    const local = String(formData.get(DUE_LOCAL_FIELD) ?? "");
    const date = new Date(local);
    formData.delete(DUE_LOCAL_FIELD);
    // An unparseable value is sent as-is so the server reports it as invalid.
    formData.set(
      "dueAt",
      local === ""
        ? ""
        : Number.isNaN(date.getTime())
          ? local
          : date.toISOString(),
    );
    return action(prev, formData);
  };
}
