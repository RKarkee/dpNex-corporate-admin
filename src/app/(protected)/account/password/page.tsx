import type { Metadata } from "next";

import { PageHeader } from "@/shared/components/page-header";

import { AccountPasswordView } from "./_components/account-password-view";

export const metadata: Metadata = { title: "Change password" };

/**
 * PW-01 — opened from the user menu. The emailed code proves the mailbox is
 * the owner's: knowing the password is not enough to change it.
 */
export default function AccountPasswordPage() {
  return (
    <>
      <PageHeader
        title="Change password"
        description="First confirm your current password. We will email you a code."
      />
      <AccountPasswordView />
    </>
  );
}
