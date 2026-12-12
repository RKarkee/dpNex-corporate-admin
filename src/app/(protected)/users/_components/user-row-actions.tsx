"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, KeyRound, Pencil, Trash2 } from "lucide-react";

import { useOptionalSession } from "@/shared/auth/session-context";
import { displayName, type User } from "@/shared/auth/types";
import { Button } from "@/shared/components/ui/button";

import { ResetPasswordDialog, useCanResetPassword } from "./reset-password-dialog";

/**
 * View, edit and delete for one row.
 *
 * The three controls are **not** permission-gated. Hiding a button is
 * presentation, never access control — the API is what refuses the operation,
 * and a 403 already surfaces as a toast through the client's error
 * interceptor. Gating them here only meant a permission name we guessed wrong
 * silently removed a control the account could actually use, which is what
 * happened with `delete_user`.
 *
 * Every button carries the person's name in its accessible name — seven
 * identical "Edit" buttons down a column tell a screen-reader user nothing
 * about which row they are on.
 */
export function UserRowActions({
  user,
  onDelete,
  deleting = false,
}: {
  user: User;
  onDelete: (user: User) => void;
  /** This row's delete is in flight. */
  deleting?: boolean;
}) {
  const signedIn = useOptionalSession();
  const name = displayName(user);

  // Visible but inert on your own row: deleting the account you are signed in
  // as would sign you out mid-action and leave the confirm dialog talking
  // about a session that no longer exists.
  const isSelf = user.id === signedIn?.id;

  // PW-06: the one control here that IS gated — the guide asks for it to be
  // shown only with `corporate_reset_user_password`, never on your own row.
  const canReset = useCanResetPassword(user);
  const [resetting, setResetting] = React.useState(false);

  return (
    <div className="flex items-center justify-end gap-0.5 sm:gap-1">
      <Button variant="ghost" size="icon-sm" asChild>
        <Link href={`/users/${user.id}`} aria-label={`View ${name}`}>
          <Eye className="size-4" />
        </Link>
      </Button>

      <Button variant="ghost" size="icon-sm" asChild>
        <Link href={`/users/${user.id}/edit`} aria-label={`Edit ${name}`}>
          <Pencil className="size-4" />
        </Link>
      </Button>

      {canReset ? (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setResetting(true)}
          aria-label={`Reset password for ${name}`}
          title="Reset password"
          className="text-primary hover:bg-primary/10 hover:text-primary"
        >
          <KeyRound className="size-4" />
        </Button>
      ) : null}

      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => onDelete(user)}
        disabled={deleting || isSelf}
        aria-label={isSelf ? "You cannot delete your own account" : `Delete ${name}`}
        title={isSelf ? "You cannot delete your own account" : undefined}
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="size-4" />
      </Button>
      {canReset ? (
        <ResetPasswordDialog user={resetting ? user : null} onClose={() => setResetting(false)} />
      ) : null}
    </div>
  );
}
