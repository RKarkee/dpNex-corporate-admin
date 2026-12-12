"use client";

import { Check, Info, X } from "lucide-react";

import { usePasswordRules } from "@/shared/hooks/use-password-rules";
import { visibleRules } from "@/shared/lib/password-rules";
import { cn } from "@/shared/lib/utils";

/**
 * The live rule checklist under every new-password field. Rules come from
 * `GET /password-policy`; the server checks again and its 422 texts win.
 */
export function PasswordChecklist({
  value,
  confirmation,
  className,
}: {
  value: string;
  confirmation?: string;
  className?: string;
}) {
  // "Typed twice, the same both times." shows only where the confirmation is passed.
  const rules = visibleRules(usePasswordRules(), confirmation);
  return (
    <ul className={cn("mt-2 grid gap-1 text-xs sm:grid-cols-2", className)} aria-label="Password requirements">
      {rules.map((rule) => {
        // A rule the server checks but this screen cannot: text only, no tick.
        const info = rule.informational === true;
        const ok = !info && rule.test(value, confirmation);
        return (
          <li
            key={rule.id}
            className={cn("flex items-center gap-1.5", ok ? "text-success" : "text-muted-foreground")}
          >
            {info ? (
              <Info className="size-3.5" aria-hidden />
            ) : ok ? (
              <Check className="size-3.5" aria-hidden />
            ) : (
              <X className="size-3.5" aria-hidden />
            )}
            <span>
              {rule.label}
              <span className="sr-only">{info ? " — checked when you save" : ok ? " — done" : " — missing"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
