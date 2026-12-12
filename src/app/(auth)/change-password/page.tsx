import type { Metadata } from "next";

import { ForcedChangePasswordScreen } from "./_components/forced-change-password-screen";

export const metadata: Metadata = { title: "Choose a new password" };

/**
 * PW-02 — after an administrator reset with "must change at next sign-in".
 * Every other call answers 403 `password_change_required` until it is done,
 * so this screen has no app shell — only "Sign out".
 */
export default function ForcedChangePasswordPage() {
  return <ForcedChangePasswordScreen />;
}
