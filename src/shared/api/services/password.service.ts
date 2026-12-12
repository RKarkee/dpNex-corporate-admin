import { privateApiClient } from "@/shared/api/private-client";
import { publicApiClient } from "@/shared/api/public-client";

/**
 * Password flows — matched one by one against the Postman collection
 * "DPNEX — Password APIs (2026-12-10)".
 *
 * Every call is `silent`: the screens show the server's own sentences under
 * their fields, so the client's fallback toast would only repeat them.
 * The corporate header (`X-Corporate-Code`) is added by `privateApiClient`;
 * without it the shared routes answer 422 "Required Header Missing.".
 *
 * Timings (`expires_in`, `resend_available_in`, `retry_after`) always come
 * from the answer; never hard-code the 10 minutes / 60 seconds.
 */

/** `POST /password/change/otp` and its resend. */
export interface ChangeOtpChallenge {
  /** false → codes are switched off for this user type: send step 2 without `otp`. */
  otp_required: boolean;
  expires_in?: number;
  resend_available_in?: number;
  /** Masked address to show on screen, e.g. `j***@example.com`. */
  sent_to?: string;
}

/** `POST /auth/password/forgot` and its resend. */
export interface ForgotChallenge {
  expires_in: number;
  resend_available_in: number;
}

/** `POST /auth/password/forgot/verify`. */
export interface ForgotVerifyResult {
  reset_token: string;
  reset_token_expires_in: number;
}

export interface Answer<T> {
  data: T;
  message?: string;
}

/* ---------------------------------------------------------------- PW-01/02 */

/** Step 1 — the current (or temporary) password is the proof; a code is emailed. */
export async function requestChangeOtp(current_password: string): Promise<Answer<ChangeOtpChallenge>> {
  const result = await privateApiClient.mutate<ChangeOtpChallenge>(
    "POST",
    "/password/change/otp",
    { current_password },
    { silent: true },
  );
  return { data: result.data, message: result.message };
}

/** Resend — no body. 422 on `otp` when there is no live code any more. */
export async function resendChangeOtp(): Promise<Answer<ChangeOtpChallenge>> {
  const result = await privateApiClient.mutate<ChangeOtpChallenge>(
    "POST",
    "/password/change/otp/resend",
    undefined,
    { silent: true },
  );
  return { data: result.data, message: result.message };
}

/** Step 2. `otp` is left out when step 1 answered `otp_required: false`. */
export async function changePassword(body: {
  current_password: string;
  otp?: string;
  password: string;
  password_confirmation: string;
}): Promise<Answer<{ must_change_password: boolean }>> {
  const result = await privateApiClient.mutate<{ must_change_password: boolean }>(
    "POST",
    "/password/change",
    body,
    { silent: true },
  );
  return { data: result.data, message: result.message };
}

/* ------------------------------------------------------------------- PW-03 */
// Public: no session exists. The answers are the same for every address, so
// they never tell whether an account exists.

export async function requestForgotCode(email: string): Promise<Answer<ForgotChallenge>> {
  const result = await publicApiClient.mutate<ForgotChallenge>(
    "POST",
    "/auth/password/forgot",
    { email },
    { silent: true },
  );
  return { data: result.data, message: result.message };
}

export async function resendForgotCode(email: string): Promise<Answer<ForgotChallenge>> {
  const result = await publicApiClient.mutate<ForgotChallenge>(
    "POST",
    "/auth/password/forgot/resend",
    { email },
    { silent: true },
  );
  return { data: result.data, message: result.message };
}

export async function verifyForgotCode(email: string, otp: string): Promise<Answer<ForgotVerifyResult>> {
  const result = await publicApiClient.mutate<ForgotVerifyResult>(
    "POST",
    "/auth/password/forgot/verify",
    { email, otp },
    { silent: true },
  );
  return { data: result.data, message: result.message };
}

export async function resetWithToken(body: {
  email: string;
  reset_token: string;
  password: string;
  password_confirmation: string;
}): Promise<Answer<unknown>> {
  const result = await publicApiClient.mutate<unknown>(
    "POST",
    "/auth/password/forgot/reset",
    body,
    { silent: true },
  );
  return { data: result.data, message: result.message };
}

/* ------------------------------------------------------------------- PW-06 */

export type CorporateResetBody =
  | { mode: "manual"; password: string; password_confirmation: string; must_change_password: boolean }
  | { mode: "generated" };

/**
 * A corporate administrator resets a user of their own corporate
 * (permission `corporate_reset_user_password`). Another corporate's user —
 * or any id outside the caller's corporate — answers 404, on purpose.
 */
export async function resetCorporateUserPassword(
  userId: number | string,
  body: CorporateResetBody,
): Promise<Answer<{ mode: "manual" | "generated"; must_change_password: boolean }>> {
  const result = await privateApiClient.mutate<{ mode: "manual" | "generated"; must_change_password: boolean }>(
    "POST",
    `/corporate/users/${userId}/reset-password`,
    body,
    { silent: true },
  );
  return { data: result.data, message: result.message };
}
