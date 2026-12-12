"use client";

import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { useGateScreen } from "@/shared/auth/use-gate-screen";
import { AuthCard, ChangePasswordForm } from "@/shared/components/auth";

export function ForcedChangePasswordScreen() {
  const router = useRouter();
  const { ready, signOut } = useGateScreen("password");

  if (!ready) {
    return (
      <div role="status" aria-label="Loading" className="grid place-items-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <AuthCard
      title="Choose a new password"
      description="Your password was reset by an administrator. Choose a new password to continue."
      footer={
        <button type="button" onClick={signOut} className="text-sm font-medium text-primary hover:underline">
          Sign out
        </button>
      }
    >
      <ChangePasswordForm mode="forced" onDone={() => router.replace("/dashboard")} />
    </AuthCard>
  );
}
