import type { Metadata } from "next";

import { EmailVerificationScreen } from "./_components/email-verification-screen";

export const metadata: Metadata = { title: "Verify your email" };

/**
 * PW-09 — shown after sign-in while the address is unverified (the API
 * refuses almost everything until then), and the landing page of the button
 * in the verification email (`?url=<signed API link>`, PW-07).
 */
export default function EmailVerificationPage() {
  return <EmailVerificationScreen />;
}
