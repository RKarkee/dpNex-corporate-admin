"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";

import { retryAfterOf, isApiError } from "@/shared/api/errors";
import { hydratePermissions } from "@/shared/api/services/auth.service";
import {
  sendVerificationEmail,
  verifyEmailLink,
  verifyEmailOtp,
} from "@/shared/api/services/email-verification.service";
import { useAuthStore } from "@/shared/auth/auth-store";
import { useGateScreen } from "@/shared/auth/use-gate-screen";
import { AuthCard, AuthNotice, OtpField, ResendButton } from "@/shared/components/auth";
import { toast } from "@/shared/components/toast";
import { Button } from "@/shared/components/ui/button";
import { tooManyAttempts, useCountdown } from "@/shared/hooks/use-countdown";

/**
 * Verify the signed-in user's own address — by the 6-digit code, or by the
 * button in the same email (`?url=`). "Send a new email" starts enabled: the
 * first email was sent when the account was created.
 */
export function EmailVerificationScreen() {
  const router = useRouter();

  // The signed link from the email, read once and taken out of the address
  // bar. Read before the gate check: with a link in hand the page stays even
  // if the store does not know about the gate yet.
  // `undefined` only during the server render, where there is no address.
  const [link] = React.useState<string | null | undefined>(() =>
    typeof window === "undefined" ? undefined : new URLSearchParams(window.location.search).get("url"),
  );
  React.useEffect(() => {
    if (link) window.history.replaceState({}, "", "/email-verification");
  }, [link]);

  const { ready, signOut } = useGateScreen("verify-email", {
    stayWithoutGate: !!link,
    wait: link === undefined,
  });

  const [otp, setOtp] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [fieldError, setFieldError] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [codeAvailable, setCodeAvailable] = React.useState(true);
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const [expiresIn, setExpiresIn] = React.useState<number | null>(null);
  const [linkState, setLinkState] = React.useState<"idle" | "checking" | "failed">("idle");
  const [done, setDone] = React.useState(false);
  const resend = useCountdown();
  const startedLink = React.useRef(false);

  const finish = React.useCallback(async () => {
    setDone(true);
    toast.success("Your email is verified.");
    useAuthStore.getState().setGate(null);
    // `/me` now answers; it may also open the next gate (a forced password
    // change after an administrator reset).
    await hydratePermissions().catch(() => {});
    const gate = useAuthStore.getState().gate;
    router.replace(gate === "password" ? "/change-password" : "/dashboard");
  }, [router]);

  // The button in the email: call the signed link once, as the user.
  React.useEffect(() => {
    if (!ready || !link || startedLink.current) return;
    startedLink.current = true;
    setLinkState("checking");
    verifyEmailLink(link)
      .then(finish)
      .catch(() => setLinkState("failed"));
  }, [ready, link, finish]);

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setFieldError(null);
    if (otp.length !== 6) {
      setFieldError("Enter the 6-digit code from the email.");
      return;
    }
    setPending(true);
    try {
      await verifyEmailOtp(otp);
      await finish();
    } catch (err) {
      const wait = retryAfterOf(err);
      if (wait) {
        resend.start(wait);
        setError(tooManyAttempts(wait));
      } else if (isApiError(err) && err.fieldError("otp")) {
        const text = err.fieldError("otp")!;
        setOtp("");
        setFieldError(text);
        // Codes switched off for this user group: link only.
        if (/cannot be verified by code/i.test(text)) setCodeAvailable(false);
      } else {
        setError(isApiError(err) ? err.message : "Something went wrong. Please try again.");
      }
    } finally {
      setPending(false);
    }
  }

  async function sendNew() {
    setSending(true);
    setError(null);
    try {
      const answer = await sendVerificationEmail();
      if (answer.data.already_verified) {
        await finish();
        return;
      }
      toast.success(answer.message ?? "Verification email sent.");
      setSentTo(answer.data.sent_to ?? null);
      setExpiresIn(answer.data.expires_in ?? null);
      setOtp("");
      setFieldError(null);
      if (answer.data.methods && !answer.data.methods.includes("otp")) setCodeAvailable(false);
      resend.start(answer.data.resend_available_in ?? 60);
    } catch (err) {
      const wait = retryAfterOf(err);
      if (wait) {
        resend.start(wait);
        setError(tooManyAttempts(wait));
      } else {
        setError(isApiError(err) ? err.message : "Something went wrong. Please try again.");
      }
    } finally {
      setSending(false);
    }
  }

  if (!ready || link === undefined || linkState === "checking") {
    return (
      <div role="status" aria-label="Loading" className="grid place-items-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (done) {
    return (
      <AuthCard title="Your email is verified">
        <div className="flex justify-center">
          <MailCheck className="size-10 text-success" aria-hidden />
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Verify your email address"
      description="Enter the 6-digit code from the verification email, or click the button in that email."
      footer={
        <button type="button" onClick={signOut} className="text-sm font-medium text-primary hover:underline">
          Sign out
        </button>
      }
    >
      <div className="space-y-5">
        {linkState === "failed" ? (
          <AuthNotice kind="warning">
            This link has expired. Enter the code from the email or send a new one.
          </AuthNotice>
        ) : null}

        {codeAvailable ? (
          <form className="space-y-4" onSubmit={verify} noValidate>
            <OtpField value={otp} onChange={setOtp} error={fieldError} autoFocus disabled={pending} />
            <Button type="submit" size="lg" className="w-full" disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : null}
              Verify
            </Button>
          </form>
        ) : (
          <AuthNotice>Click the button in the email to verify your address.</AuthNotice>
        )}

        {sentTo ? (
          <p className="text-sm text-muted-foreground">
            We sent a new code and link to <span className="font-medium text-foreground">{sentTo}</span>.
            {expiresIn ? ` The code is valid for ${Math.max(1, Math.round(expiresIn / 60))} minutes.` : null}
          </p>
        ) : null}

        {error ? <AuthNotice kind="error">{error}</AuthNotice> : null}

        <div className="text-center">
          <ResendButton
            seconds={resend.seconds}
            onResend={sendNew}
            pending={sending}
            disabled={pending}
            label="Send a new email"
          />
        </div>
      </div>
    </AuthCard>
  );
}
