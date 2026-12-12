import { publicApiClient } from "@/shared/api/public-client";

/**
 * `GET /password-policy` — the rules every new password must meet, as the
 * server is configured. Public, so the signed-out forgot-password screen can
 * use it. Not in the Postman collections: the answer is read defensively by
 * `buildPasswordRules`, and the backend defaults apply if it cannot be read.
 */
export async function fetchPasswordPolicy(): Promise<unknown> {
  const body = await publicApiClient.get<unknown>("/password-policy", { silent: true });
  if (body && typeof body === "object" && "policy" in body) {
    return (body as { policy: unknown }).policy;
  }
  return body ?? null;
}
