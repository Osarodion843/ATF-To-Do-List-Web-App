import "server-only";
import { cache } from "react";

/**
 * One timestamp per request. Every component rendered for the request sees the
 * same "now", and passing it to Client Components keeps time-dependent output
 * (like overdue badges) identical on the server and during hydration.
 */
export const requestTime = cache((): number => Date.now());
