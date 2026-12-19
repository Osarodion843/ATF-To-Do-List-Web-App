import { randomBytes, randomUUID } from "node:crypto";

/** Prefix for every account the browser tests create, so teardown can find them. */
export const E2E_EMAIL_PREFIX = "e2e-test-";

/** A fresh throwaway account. Never a real person's credentials. */
export function newTestUser() {
  return {
    email: `${E2E_EMAIL_PREFIX}${randomUUID()}@example.com`,
    password: randomBytes(18).toString("base64url"),
  };
}
