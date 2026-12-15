"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2 } from "lucide-react";

import { fieldTexts, isApiError, retryAfterOf } from "@/shared/api/errors";
import { resetCorporateUserPassword, type CorporateResetBody } from "@/shared/api/services/password.service";
// Uncomment with RESET_PERMISSION below:
// import { can } from "@/shared/auth/permissions";
import { useOptionalSession } from "@/shared/auth/session-context";
import { displayName, type User } from "@/shared/auth/types";
import { AuthNotice, PasswordChecklist, PasswordInput } from "@/shared/components/auth";
import { toast } from "@/shared/components/toast";
import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Label } from "@/shared/components/ui/label";
import { tooManyAttempts } from "@/shared/hooks/use-countdown";
import { usePasswordRules } from "@/shared/hooks/use-password-rules";
import { missingRulesText } from "@/shared/lib/password-rules";
import { cn } from "@/shared/lib/utils";

/**
 * `corporate_reset_user_password` (role corporate_admin).
 * TEMPORARILY NOT CHECKED: the name is not in the role payload yet (15 Dec),
 * so the button showed for nobody. Uncomment this and the check in
 * `useCanResetPassword` once backend adds the permission.
 */
// export const RESET_PERMISSION = "corporate_reset_user_password";

type Mode = CorporateResetBody["mode"];

/**
 * PW-06 — a corporate administrator resets the password of a user of their
 * own corporate: `POST /corporate/users/{id}/reset-password`.
 *
 *   manual    → { mode, password, password_confirmation, must_change_password }
 *   generated → { mode } — the server emails a temporary password (never
 *               returned) and always forces a change at the next sign-in.
 *
 * The user's other sessions are signed out and they are told by email.
 * Your own account is refused (403): change it from the user menu.
 */
export function ResetPasswordDialog({
  user,
  onClose,
}: {
  user: User | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const rules = usePasswordRules();
  const [mode, setMode] = React.useState<Mode>("manual");
  const [password, setPassword] = React.useState("");
  const [confirmation, setConfirmation] = React.useState("");
  const [mustChange, setMustChange] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [passwordProblems, setPasswordProblems] = React.useState<string[]>([]);
  const [confirmError, setConfirmError] = React.useState<string | null>(null);

  const reset = useMutation({
    mutationFn: () =>
      resetCorporateUserPassword(
        user!.id,
        mode === "manual"
          ? { mode, password, password_confirmation: confirmation, must_change_password: mustChange }
          : { mode },
      ),
    onSuccess: (answer) => {
      const base = answer.message ?? "Password reset.";
      toast.success(
        mode === "manual" ? `${base} Give the new password to the user through a safe channel.` : base,
      );
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      close(true);
    },
    onError: (err) => {
      const wait = retryAfterOf(err);
      if (wait) return setError(tooManyAttempts(wait));
      if (!isApiError(err)) return setError("Something went wrong. Please try again.");
      if (err.status === 404) return setError("User not found.");
      if (fieldTexts(err, "password").length) return setPasswordProblems(fieldTexts(err, "password"));
      if (err.fieldError("password_confirmation")) return setConfirmError(err.fieldError("password_confirmation")!);
      // 403: own account, or no permission — `errors.error` names which.
      setError(err.fieldError("error") ?? err.message);
    },
  });

  function close(force = false) {
    if (reset.isPending && !force) return;
    setMode("manual");
    setPassword("");
    setConfirmation("");
    setMustChange(true);
    setError(null);
    setPasswordProblems([]);
    setConfirmError(null);
    onClose();
  }

  function submit() {
    setError(null);
    setPasswordProblems([]);
    setConfirmError(null);
    if (mode === "manual") {
      const missing = missingRulesText(rules, password);
      if (!password || missing) {
        setPasswordProblems([password ? missing! : "Enter a new password."]);
        return;
      }
      if (!confirmation || password !== confirmation) {
        setConfirmError(confirmation ? "The two passwords don't match." : "Enter the new password again.");
        return;
      }
    }
    reset.mutate();
  }

  return (
    <Dialog open={user !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Reset password</DialogTitle>
          <DialogDescription>
            {user ? `Reset the password for ${displayName(user)} (${user.email}).` : null}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium text-foreground">How should the password be set?</legend>
            <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="How the password is set">
              <ModeOption
                checked={mode === "manual"}
                title="Set a password now"
                description="You choose it and share it with the user."
                onSelect={() => setMode("manual")}
              />
              <ModeOption
                checked={mode === "generated"}
                title="Email a temporary password"
                description="The server creates it and sends it to the user."
                onSelect={() => setMode("generated")}
              />
            </div>
          </fieldset>

          {mode === "manual" ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="reset-password">New password</Label>
                <PasswordInput
                  id="reset-password"
                  name="password"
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
                <Label htmlFor="reset-password-confirmation">Confirm new password</Label>
                <PasswordInput
                  id="reset-password-confirmation"
                  name="password_confirmation"
                  value={confirmation}
                  onChange={setConfirmation}
                  autoComplete="new-password"
                  invalid={!!confirmError}
                />
                {confirmError || (confirmation && confirmation !== password) ? (
                  <p className="text-xs text-destructive">{confirmError ?? "The two passwords don't match."}</p>
                ) : null}
              </div>
            </>
          ) : (
            <AuthNotice>The user gets an email with a temporary password. You never see it.</AuthNotice>
          )}

          <label className={cn("flex items-start gap-2.5 text-sm", mode === "generated" && "opacity-80")}>
            <Checkbox
              checked={mode === "generated" ? true : mustChange}
              disabled={mode === "generated"}
              onCheckedChange={(checked) => setMustChange(checked === true)}
              className="mt-0.5"
            />
            <span>
              Require a password change at the next sign-in
              <span className="block text-xs text-muted-foreground">
                {mode === "generated"
                  ? "Always on for an emailed temporary password."
                  : "The user picks their own password before reaching the portal."}
              </span>
            </span>
          </label>

          {error ? <AuthNotice kind="error">{error}</AuthNotice> : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => close()} disabled={reset.isPending}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={reset.isPending}>
            {reset.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            Reset password
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ModeOption({
  checked,
  title,
  description,
  onSelect,
}: {
  checked: boolean;
  title: string;
  description: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={cn(
        "rounded-lg border p-3 text-left transition-colors",
        checked ? "border-primary bg-primary/5" : "border-border hover:bg-accent",
      )}
    >
      <span className="block text-sm font-medium text-foreground">{title}</span>
      <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
    </button>
  );
}

/**
 * The guide (PW-06): shown only with `corporate_reset_user_password`, and
 * never for your own account (you change yours from the user menu).
 */
export function useCanResetPassword(target: Pick<User, "id"> | null | undefined): boolean {
  const signedIn = useOptionalSession();
  if (!signedIn || !target || target.id === signedIn.id) return false;
  // return can(signedIn, RESET_PERMISSION);
  return true;
}

/** A primary "Reset password" button that opens the dialog. */
export function ResetPasswordAction({ user, className }: { user: User; className?: string }) {
  const [open, setOpen] = React.useState(false);
  if (!useCanResetPassword(user)) return null;
  return (
    <>
      <Button type="button" className={className} onClick={() => setOpen(true)}>
        <KeyRound className="size-4" />
        Reset password
      </Button>
      <ResetPasswordDialog user={open ? user : null} onClose={() => setOpen(false)} />
    </>
  );
}
