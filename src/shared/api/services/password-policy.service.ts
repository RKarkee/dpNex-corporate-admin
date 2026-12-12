import { publicApiClient } from "@/shared/api/public-client";

/**
 * `GET /password-policy` — public, so the signed-out forgot-password screen
 * can use it too. Answer: `{ status, message, data: { password_policy: {
 * min_length, max_length, requires_*, rules: [{ key, text }], patterns } } }`.
 * The client peels the envelope; this returns `password_policy` (or null).
 */
export async function fetchPasswordPolicy(): Promise<unknown> {
  return publicApiClient.get<unknown>("/password-policy", { unwrap: "password_policy", silent: true });
}
