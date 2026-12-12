"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";

import { fieldTexts, isApiError, retryAfterOf } from "@/shared/api/errors";
import { hydratePermissions } from "@/shared/api/services/auth.service";
import {
  changePassword,
  requestChangeOtp,
  resendChangeOtp,
  type ChangeOtpChallenge,
} from "@/shared/api/services/password.service";
import { useAuthStore } from "@/shared/auth/auth-store";
import { toast } from "@/shared/components/toast";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
import { formatCountdown, tooManyAttempts, useCountdown } from "@/shared/hooks/use-countdown";
import { usePasswordRules } from "@/shared/hooks/use-password-rules";
import { missingRulesText } from "@/shared/lib/password-rules";
import { cn } from "@/shared/lib/utils";

import { AuthNotice } from "./auth-notice";
import { OtpField } from "./otp-field";
import { PasswordChecklist } from "./password-checklist";
import { PasswordInput } from "./password-input";
import { ResendButton } from "./resend-button";

/**
 * PW-01 / PW-02 — change your own password with an emailed code.
 *
 *   1. POST /password/change/otp        { current_password }   → code emailed
 *   2. POST /password/change            { current_password, otp, password, password_confirmation }
 *      POST /password/change/otp/resend (no body)              → new code
 *
 * `otp_required: false` (codes switched off for this user type) → step 2
 * without the code field. The current password is kept in component state
 * only — the API needs it again in step 2 — and is never stored.
 *
 * `normal` sits inside the app shell (app-sized controls); `forced` is the
 * bare screen after an administrator reset (sign-in-sized controls, the
 * current password is called "Temporary password").
 */
export function ChangePasswordForm({
  mode,
  onDone,
}: {
  mode: "normal" | "forced";
  onDone: () => void;
}) {
  const rules = usePasswordRules();
  const inApp = mode === "normal";

  const [step, setStep] = React.useState<"confirm" | "set">("confirm");
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [challenge, setChallenge] = React.useState<ChangeOtpChallenge | null>(null);
  const [otp, setOtp] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmation, setConfirmation] = React.useState("");

  const [pending, setPending] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [passwordProblems, setPasswordProblems] = React.useState<string[]>([]);

  const resend = useCountdown();
  const expiry = useCountdown();
  const otpRequired = challenge?.otp_required ?? true;
  const codeExpired = step === "set" && otpRequired && challenge !== null && expiry.seconds === 0;

  const resetFeedback = () => {
    setError(null);
    setFieldErrors({});
    setPasswordProblems([]);
  };

  /** Back to step 1, nothing kept from this attempt. */
  const restart = (message?: string) => {
    setStep("confirm");
    setCurrentPassword("");
    setChallenge(null);
    setOtp("");
    setPassword("");
    setConfirmation("");
    resetFeedback();
    if (message) setError(message);
    resend.stop();
    expiry.stop();
  };

  const rateLimited = (err: unknown) => {
    const wait = retryAfterOf(err);
    if (!wait) return false;
    resend.start(wait);
    setError(tooManyAttempts(wait));
    return true;
  };

  async function submitConfirm(event: React.FormEvent) {
    event.preventDefault();
    resetFeedback();
    if (!currentPassword) {
      setFieldErrors({
        current_password: inApp ? "Enter your current password." : "Enter your temporary password.",
      });
      return;
    }
    setPending(true);
    try {
      const { data } = await requestChangeOtp(currentPassword);
      setChallenge(data);
      setStep("set");
      setOtp("");
      if (data.otp_required) {
        resend.start(data.resend_available_in);
        expiry.start(data.expires_in);
      }
    } catch (err) {
      if (rateLimited(err)) return;
      const text = isApiError(err) ? err.fieldError("current_password") : undefined;
      if (text) setFieldErrors({ current_password: text });
      else setError(isApiError(err) ? err.message : "Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function submitChange(event: React.FormEvent) {
    event.preventDefault();
    resetFeedback();
    if (otpRequired && otp.length !== 6) {
      setFieldErrors({ otp: "Enter the 6-digit code we emailed you." });
      return;
    }
    const missing = missingRulesText(rules, password);
    if (!password || missing) {
      setPasswordProblems([password ? missing! : "Enter a new password."]);
      return;
    }
    if (!confirmation || password !== confirmation) {
      setFieldErrors({
        password_confirmation: confirmation ? "The two passwords don't match." : "Enter the new password again.",
      });
      return;
    }
    setPending(true);
    try {
      const answer = await changePassword({
        current_password: currentPassword,
        ...(otpRequired ? { otp } : {}),
        password,
        password_confirmation: confirmation,
      });
      setCurrentPassword("");
      setOtp("");
      setPassword("");
      setConfirmation("");
      // This device stays signed in; every other one is signed out.
      useAuthStore.getState().patchUser({ must_change_password: false });
      useAuthStore.getState().setGate(null);
      await hydratePermissions().catch(() => {});
      toast.success(
        `${answer.message ?? "Your password has been changed."} You stay signed in here; other devices have been signed out.`,
      );
      onDone();
    } catch (err) {
      if (rateLimited(err)) return;
      if (!isApiError(err)) {
        setError("Something went wrong. Please try again.");
        return;
      }
      if (err.fieldError("current_password")) {
        // Changed elsewhere since step 1.
        restart(err.fieldError("current_password"));
        setFieldErrors({ current_password: err.fieldError("current_password")! });
      } else if (err.fieldError("otp")) {
        setOtp("");
        setFieldErrors({ otp: err.fieldError("otp")! });
      } else if (fieldTexts(err, "password").length) {
        setPasswordProblems(fieldTexts(err, "password"));
      } else if (err.fieldError("password_confirmation")) {
        setFieldErrors({ password_confirmation: err.fieldError("password_confirmation")! });
      } else {
        setError(err.message);
      }
    } finally {
      setPending(false);
    }
  }

  async function resendCode() {
    setResending(true);
    resetFeedback();
    try {
      const answer = await resendChangeOtp();
      setChallenge(answer.data);
      setOtp("");
      resend.start(answer.data.resend_available_in);
      expiry.start(answer.data.expires_in);
      toast.success(answer.message ?? "A new code has been sent to your email address.");
    } catch (err) {
      if (rateLimited(err)) return;
      const text = isApiError(err) ? err.fieldError("otp") : undefined;
      // No live code any more: ask again with the current password.
      if (text) restart(text);
      else setError(isApiError(err) ? err.message : "Something went wrong. Please try again.");
    } finally {
      setResending(false);
    }
  }

  const submitClass = inApp ? undefined : "w-full";
  const submitSize = inApp ? "default" : "lg";

  if (step === "confirm") {
    return (
      <form className="space-y-5" onSubmit={submitConfirm} noValidate>
        <div className="space-y-2">
          <Label htmlFor="current_password">{inApp ? "Current password" : "Temporary password"}</Label>
          <PasswordInput
            id="current_password"
            value={currentPassword}
            onChange={setCurrentPassword}
            autoComplete="current-password"
            invalid={!!fieldErrors.current_password}
            describedBy={fieldErrors.current_password ? "current_password-error" : undefined}
          />
          {fieldErrors.current_password ? (
            <p id="current_password-error" className="text-xs text-destructive">
              {fieldErrors.current_password}
            </p>
          ) : null}
        </div>

        {error ? <AuthNotice kind="error">{error}</AuthNotice> : null}

        <div className={cn(inApp && "flex justify-end")}>
          <Button type="submit" size={submitSize} className={submitClass} disabled={pending || resend.seconds > 0}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : null}
            {resend.seconds > 0 && !pending ? `Try again in ${formatCountdown(resend.seconds)}` : "Send code"}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form className="space-y-5" onSubmit={submitChange} noValidate>
      {otpRequired ? (
        <>
          <p className="text-sm text-muted-foreground">
            We sent a 6-digit code to{" "}
            <span className="font-medium text-foreground">{challenge?.sent_to ?? "your email address"}</span>.
            {challenge?.expires_in
              ? ` It is valid for ${Math.max(1, Math.round(challenge.expires_in / 60))} minutes.`
              : null}
          </p>

          {codeExpired ? (
            <AuthNotice kind="warning">
              The code has expired.{" "}
              <button type="button" onClick={() => restart()} className="font-medium text-primary hover:underline">
                Start again
              </button>
            </AuthNotice>
          ) : (
            <>
              <OtpField value={otp} onChange={setOtp} error={fieldErrors.otp} autoFocus disabled={pending} />
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Expires in {formatCountdown(expiry.seconds)}</span>
                <ResendButton seconds={resend.seconds} onResend={resendCode} pending={resending} disabled={pending} />
              </div>
            </>
          )}
        </>
      ) : (
        <AuthNotice>No code is needed to change your password. Set your new password below.</AuthNotice>
      )}

      <div className="space-y-2">
        <Label htmlFor="password">New password</Label>
        <PasswordInput
          id="password"
          value={password}
          onChange={(value) => {
            setPassword(value);
            if (passwordProblems.length) setPasswordProblems([]);
          }}
          autoComplete="new-password"
          invalid={passwordProblems.length > 0}
        />
        <PasswordChecklist value={password} confirmation={confirmation} />
        {passwordProblems.map((text) => (
          <p key={text} className="text-xs text-destructive">
            {text}
          </p>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password_confirmation">Confirm new password</Label>
        <PasswordInput
          id="password_confirmation"
          value={confirmation}
          onChange={setConfirmation}
          autoComplete="new-password"
          invalid={!!fieldErrors.password_confirmation}
        />
        {fieldErrors.password_confirmation || (confirmation && confirmation !== password) ? (
          <p className="text-xs text-destructive">
            {fieldErrors.password_confirmation ?? "The two passwords don't match."}
          </p>
        ) : null}
      </div>

      {error ? <AuthNotice kind="error">{error}</AuthNotice> : null}

      <div className={cn(inApp ? "flex flex-row-reverse justify-start gap-2" : "space-y-3")}>
        <Button
          type="submit"
          size={submitSize}
          className={submitClass}
          disabled={pending || codeExpired}
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          Change password
        </Button>
        {inApp ? (
          <Button type="button" variant="outline" onClick={() => restart()} disabled={pending}>
            Back
          </Button>
        ) : null}
      </div>
    </form>
  );
}
