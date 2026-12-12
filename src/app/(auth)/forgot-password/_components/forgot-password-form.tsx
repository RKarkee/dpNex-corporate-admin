"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { fieldTexts, isApiError, retryAfterOf } from "@/shared/api/errors";
import {
  requestForgotCode,
  resendForgotCode,
  resetWithToken,
  verifyForgotCode,
} from "@/shared/api/services/password.service";
import { AuthNotice, OtpField, PasswordChecklist, PasswordInput, ResendButton } from "@/shared/components/auth";
import { toast } from "@/shared/components/toast";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { formatCountdown, tooManyAttempts, useCountdown } from "@/shared/hooks/use-countdown";
import { usePasswordRules } from "@/shared/hooks/use-password-rules";
import { missingRulesText } from "@/shared/lib/password-rules";

type Step = "email" | "code" | "password";

/**
 *   1. POST /auth/password/forgot         { email }        → code emailed (same answer for any address)
 *   2. POST /auth/password/forgot/verify  { email, otp }   → reset_token (15 min, single use)
 *      POST /auth/password/forgot/resend  { email }        → new code
 *   3. POST /auth/password/forgot/reset   { email, reset_token, password, password_confirmation }
 *
 * Always shows the server's own sentence: the answers never say whether an
 * account exists, and neither may this screen.
 */
export function ForgotPasswordForm() {
  const router = useRouter();
  const rules = usePasswordRules();

  const [step, setStep] = React.useState<Step>("email");
  const [email, setEmail] = React.useState("");
  const [otp, setOtp] = React.useState("");
  const [resetToken, setResetToken] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmation, setConfirmation] = React.useState("");

  const [pending, setPending] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [expiresIn, setExpiresIn] = React.useState<number | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [passwordProblems, setPasswordProblems] = React.useState<string[]>([]);

  const resend = useCountdown();
  const expiry = useCountdown();

  const clearFeedback = () => {
    setError(null);
    setFieldErrors({});
    setPasswordProblems([]);
  };

  const rateLimited = (err: unknown) => {
    const wait = retryAfterOf(err);
    if (!wait) return false;
    resend.start(wait);
    setError(tooManyAttempts(wait));
    return true;
  };

  const otherError = (err: unknown) =>
    setError(isApiError(err) ? err.message : "Something went wrong. Please try again.");

  async function sendCode(event: React.FormEvent) {
    event.preventDefault();
    clearFeedback();
    if (!email.trim()) {
      setFieldErrors({ email: "Enter your email address." });
      return;
    }
    setPending(true);
    try {
      const answer = await requestForgotCode(email.trim());
      setMessage(answer.message ?? null);
      setStep("code");
      setOtp("");
      setExpiresIn(answer.data.expires_in);
      resend.start(answer.data.resend_available_in);
      expiry.start(answer.data.expires_in);
    } catch (err) {
      if (rateLimited(err)) return;
      const text = isApiError(err) ? err.fieldError("email") : undefined;
      if (text) setFieldErrors({ email: text });
      else otherError(err);
    } finally {
      setPending(false);
    }
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    clearFeedback();
    if (otp.length !== 6) {
      setFieldErrors({ otp: "Enter the 6-digit code from the email." });
      return;
    }
    setPending(true);
    try {
      const answer = await verifyForgotCode(email.trim(), otp);
      setResetToken(answer.data.reset_token);
      setMessage(answer.message ?? null);
      setStep("password");
      resend.stop();
      expiry.stop();
    } catch (err) {
      if (rateLimited(err)) return;
      const text = isApiError(err) ? err.fieldError("otp") : undefined;
      if (text) {
        setOtp("");
        setFieldErrors({ otp: text });
      } else otherError(err);
    } finally {
      setPending(false);
    }
  }

  async function resendCode() {
    setResending(true);
    clearFeedback();
    try {
      const answer = await resendForgotCode(email.trim());
      setMessage(answer.message ?? null);
      setOtp("");
      setExpiresIn(answer.data.expires_in);
      resend.start(answer.data.resend_available_in);
      expiry.start(answer.data.expires_in);
      toast.success(answer.message ?? "A new code has been sent.");
    } catch (err) {
      if (!rateLimited(err)) otherError(err);
    } finally {
      setResending(false);
    }
  }

  async function setNewPassword(event: React.FormEvent) {
    event.preventDefault();
    clearFeedback();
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
      const answer = await resetWithToken({
        email: email.trim(),
        reset_token: resetToken,
        password,
        password_confirmation: confirmation,
      });
      setResetToken("");
      setPassword("");
      setConfirmation("");
      // Every device of the account is signed out; sign in again.
      toast.success(answer.message ?? "Your password has been reset. Please sign in with your new password.");
      router.replace("/login?reset=1");
    } catch (err) {
      if (rateLimited(err)) return;
      if (!isApiError(err)) return otherError(err);
      if (err.fieldError("reset_token")) {
        // Used, expired (15 min) or not this account's: start again.
        setStep("email");
        setResetToken("");
        setPassword("");
        setConfirmation("");
        setError(err.fieldError("reset_token")!);
      } else if (fieldTexts(err, "password").length) {
        setPasswordProblems(fieldTexts(err, "password"));
      } else if (err.fieldError("password_confirmation")) {
        setFieldErrors({ password_confirmation: err.fieldError("password_confirmation")! });
      } else otherError(err);
    } finally {
      setPending(false);
    }
  }

  if (step === "email") {
    return (
      <form className="space-y-5" onSubmit={sendCode} noValidate>
        <div className="space-y-2">
          <Label htmlFor="email">Email Address</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={fieldErrors.email ? true : undefined}
          />
          {fieldErrors.email ? <p className="text-xs text-destructive">{fieldErrors.email}</p> : null}
        </div>

        {error ? <AuthNotice kind="error">{error}</AuthNotice> : null}

        <Button type="submit" size="lg" className="w-full" disabled={pending || resend.seconds > 0}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          {resend.seconds > 0 && !pending ? `Try again in ${formatCountdown(resend.seconds)}` : "Send code"}
        </Button>

        <p className="text-center">
          <Link href="/login" className="text-sm font-medium text-primary hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    );
  }

  if (step === "code") {
    return (
      <form className="space-y-5" onSubmit={verifyCode} noValidate>
        {message ? <AuthNotice>{message}</AuthNotice> : null}
        <p className="text-sm text-muted-foreground">
          Enter the 6-digit code from the email.
          {expiresIn ? ` It is valid for ${Math.max(1, Math.round(expiresIn / 60))} minutes.` : null}
        </p>

        <OtpField value={otp} onChange={setOtp} error={fieldErrors.otp} autoFocus disabled={pending} />

        {expiry.seconds > 0 ? (
          <p className="text-sm text-muted-foreground">Expires in {formatCountdown(expiry.seconds)}</p>
        ) : (
          <AuthNotice kind="warning">The code has expired. Send a new one below.</AuthNotice>
        )}

        {error ? <AuthNotice kind="error">{error}</AuthNotice> : null}

        <Button type="submit" size="lg" className="w-full" disabled={pending || expiry.seconds === 0}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          Verify
        </Button>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            className="text-sm font-medium text-primary hover:underline"
            onClick={() => {
              setStep("email");
              setOtp("");
              setMessage(null);
              clearFeedback();
              resend.stop();
              expiry.stop();
            }}
          >
            Change email
          </button>
          <ResendButton seconds={resend.seconds} onResend={resendCode} pending={resending} disabled={pending} />
        </div>
      </form>
    );
  }

  return (
    <form className="space-y-5" onSubmit={setNewPassword} noValidate>
      {message ? <AuthNotice kind="success">{message}</AuthNotice> : null}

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

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={pending}
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : null}
        Set new password
      </Button>
    </form>
  );
}
