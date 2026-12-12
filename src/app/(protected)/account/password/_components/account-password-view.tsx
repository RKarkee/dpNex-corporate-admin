"use client";

import { useRouter } from "next/navigation";

import { ChangePasswordForm } from "@/shared/components/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";

export function AccountPasswordView() {
  const router = useRouter();
  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Confirm it&apos;s you</CardTitle>
        <CardDescription>
          Changing your password signs your other devices out. This one stays signed in.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChangePasswordForm mode="normal" onDone={() => router.push("/dashboard")} />
      </CardContent>
    </Card>
  );
}
