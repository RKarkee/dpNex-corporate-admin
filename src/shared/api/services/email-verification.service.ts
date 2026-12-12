import { API_BASE_URL } from "@/shared/config/env";
import { privateApiClient } from "@/shared/api/private-client";

/**
 * PW-09 — matched against the Postman collection
 * "DPNEX — Email verification APIs (2026-12-11)".
 *
 * The verification email carries a button (signed link) AND a 6-digit code;
 * either verifies. Any portal's token works and no `X-Corporate-Code` is
 * required (the private client may still send it; the API ignores it here).
 */
export interface VerificationNotification {
  already_verified?: boolean;
  methods?: Array<"link" | "otp">;
  expires_in?: number;
  resend_available_in?: number;
  sent_to?: string;
}

/** `POST /email/verify/otp` → `{ email_verified, already_verified }`. */
export async function verifyEmailOtp(otp: string) {
  const result = await privateApiClient.mutate<{ email_verified: boolean; already_verified: boolean }>(
    "POST",
    "/email/verify/otp",
    { otp: otp.replace(/\s+/g, "") },
    { silent: true },
  );
  return { data: result.data, message: result.message };
}

/**
 * `POST /email/verification-notification` — no body. Success is **202**
 * (a new code + link sent) or 200 with `already_verified: true` (nothing sent).
 */
export async function sendVerificationEmail() {
  const result = await privateApiClient.mutate<VerificationNotification>(
    "POST",
    "/email/verification-notification",
    undefined,
    { silent: true },
  );
  return { data: result.data ?? {}, message: result.message, status: result.status };
}

/**
 * True only for `<API origin>/…/email/verify/{id}/{hash}?…`.
 *
 * The link arrives in the page's address (`?url=…`) and is called WITH the
 * user's bearer token — so it may only ever go to our own API's verify route.
 * Anything else would hand the token to whatever site the query names.
 */
export function isApiVerifyLink(url: string): boolean {
  try {
    const api = new URL(API_BASE_URL);
    const link = new URL(url);
    return link.origin === api.origin && /\/email\/verify\/\d+\/[^/]+$/.test(link.pathname);
  } catch {
    return false;
  }
}

/** `GET /email/verify/{id}/{hash}?expires=…&signature=…` — 204 means verified. */
export async function verifyEmailLink(url: string): Promise<void> {
  if (!isApiVerifyLink(url)) throw new Error("Not a verification link.");
  await privateApiClient.request("GET", url, undefined, { silent: true });
}
