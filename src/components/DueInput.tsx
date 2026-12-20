import { DUE_LOCAL_FIELD } from "@/lib/due-dates";

/** Optional due date and time, in the user's local time. */
export function DueInput({
  id,
  defaultValue = "",
}: {
  id: string;
  defaultValue?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <label htmlFor={id} className="text-sm text-muted">
        Due <span className="sr-only">date and time</span>(optional)
      </label>
      <input
        id={id}
        name={DUE_LOCAL_FIELD}
        type="datetime-local"
        defaultValue={defaultValue}
        className="input w-auto min-w-0"
      />
    </div>
  );
}
