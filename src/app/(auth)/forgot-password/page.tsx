import type { Metadata } from "next";

import { AuthCard } from "@/shared/components/auth";

import { ForgotPasswordForm } from "./_components/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password" };

/**
 * PW-03 — forgot password by emailed code (corporate users get a code, not a
 * link: `PASSWORD_FORGOT_CORPORATE=otp`). One page, three steps; a reload
 * starts again at step 1 because the reset token lives only in state.
 */
export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Forgot your password?"
      description="Enter your email address and we'll send you a 6-digit code to reset it."
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
