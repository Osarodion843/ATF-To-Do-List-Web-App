import { unstable_rethrow } from "next/navigation";
import type { ActionState } from "@/lib/types";

export const FAILURE_MESSAGE = "Something went wrong. Please try again.";

type FormAction<S> = (prev: S, formData: FormData) => Promise<S>;

/**
 * Wraps a server action used by a form so that a thrown error (offline, server
 * down) becomes form state with a message instead of crashing the page.
 * Next.js redirects pass through untouched.
 */
export function catchFailures<S>(
  action: FormAction<S>,
  onFailure: (formData: FormData) => S,
): FormAction<S> {
  return async (prev, formData) => {
    try {
      return await action(prev, formData);
    } catch (error) {
      unstable_rethrow(error);
      return onFailure(formData);
    }
  };
}

/** Same idea for a server action called directly, outside a form. */
export async function callSafely(
  send: () => Promise<ActionState>,
): Promise<ActionState> {
  try {
    return await send();
  } catch (error) {
    unstable_rethrow(error);
    return { error: FAILURE_MESSAGE };
  }
}
