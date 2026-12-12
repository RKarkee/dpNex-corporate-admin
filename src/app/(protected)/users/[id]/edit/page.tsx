"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound } from "lucide-react";

import { RequirePermission } from "@/shared/auth/require-permission";
import { PageHeader } from "@/shared/components/page-header";
import { useOptionalSession } from "@/shared/auth/session-context";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";

import { ResetPasswordAction, useCanResetPassword } from "../../_components/reset-password-dialog";
import { UserForm, type UserFormValues } from "../../_components/user-form";
import { useUpdateUser } from "../../_hooks/use-update-user";
import { useUser } from "../../_hooks/use-user";
import { UserNotFound } from "../_components/user-not-found";

export default function EditUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Next 15+ hands params in as a promise; `use()` unwraps it during render.
  const { id } = React.use(params);
  const userId = Number(id);
  const valid = Number.isFinite(userId);

  const query = useUser(valid ? userId : undefined);
  const updateUser = useUpdateUser(userId);
  const signedIn = useOptionalSession();
  const isSelf = signedIn?.id === userId;
  const canReset = useCanResetPassword(query.data);

  function handleSubmit(values: UserFormValues) {
    updateUser.mutate({
      fields: {
        first_name: values.first_name,
        last_name: values.last_name,
        email: values.email,
        phone: values.phone,
        disabled: values.disabled,
        image: values.image,
      },
      roles: values.roles,
      // The form compares against what the record arrived with, so a name-only
      // edit does not spend a second request re-sending the same roles.
      rolesChanged: values.rolesChanged,
    });
  }

  if (!valid || (query.isError && !query.data)) return <UserNotFound />;

  return (
    <RequirePermission permission="edit_user">
      <PageHeader
        title="Edit user"
        description="Update this person's details, status and roles."
        actions={
          // The same control the detail page uses, rather than a bare text
          // link above the title — one way back from every user screen.
          <Button variant="outline" asChild className="flex-1 sm:flex-none">
            <Link href={`/users/${userId}`}>
              <ArrowLeft className="size-4" />
              Back
            </Link>
          </Button>
        }
      />

      <div className="max-w-3xl">
        <UserForm
          mode="edit"
          user={query.data}
          loading={query.isLoading}
          submitting={updateUser.isPending}
          error={updateUser.error}
          onSubmit={handleSubmit}
          cancelHref={`/users/${userId}`}
        />

        {/* Passwords are never part of the user update. A new one goes through
            the reset endpoint (PW-06), which applies the password policy,
            signs the user out everywhere and is audited — or, for your own
            account, the change-password flow with an emailed code. Outside
            the form so its button can never submit the update. */}
        {query.data && (isSelf || canReset) ? (
          <Card className="mt-6 p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-foreground">Account and security</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isSelf
                    ? "This is your own account. Change your password with your current password and an emailed code."
                    : "Set a new password that meets the password policy, or email the user a temporary one. They are signed out everywhere."}
                </p>
              </div>
              {isSelf ? (
                <Button asChild className="shrink-0">
                  <Link href="/account/password">
                    <KeyRound className="size-4" />
                    Change my password
                  </Link>
                </Button>
              ) : (
                <ResetPasswordAction user={query.data} className="shrink-0" />
              )}
            </div>
          </Card>
        ) : null}
      </div>
    </RequirePermission>
  );
}
