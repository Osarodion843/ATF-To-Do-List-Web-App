"use client";

import { logOut } from "@/lib/actions/auth";
import { unsubscribeThisDevice } from "@/lib/push-client";
import { SubmitButton } from "./SubmitButton";

/** Logs out, and stops this device showing the account's reminders. */
export function LogOutButton() {
  return (
    <form
      action={logOut}
      onSubmit={() => {
        // Best effort, not awaited: logging out must never wait on this.
        void unsubscribeThisDevice().catch(() => {});
      }}
    >
      <SubmitButton variant="secondary" pendingLabel="Logging out…">
        Log out
      </SubmitButton>
    </form>
  );
}
