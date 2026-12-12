import * as React from "react";

import { cn } from "@/shared/lib/utils";

const STYLES = {
  // `text-<kind>`, not `text-<kind>-foreground`: the foreground tokens are
  // white, meant for text on a filled chip, and vanish on these pale surfaces.
  // The app's primary colour for the server's own sentences ("If an account
  // with this email…", "Code verified. Choose a new password.").
  info: "border-primary/20 bg-primary/5 text-primary",
  success: "border-success-border bg-success-surface text-success",
  warning: "border-warning-border bg-warning-surface text-warning",
  error: "border-danger-border bg-danger-surface text-destructive",
} as const;

/** A sentence from the server (or about it) above or below a form. */
export function AuthNotice({
  kind = "info",
  children,
  className,
}: {
  kind?: keyof typeof STYLES;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={cn("rounded-lg border px-3 py-2 text-sm", STYLES[kind], className)}
    >
      {children}
    </div>
  );
}
