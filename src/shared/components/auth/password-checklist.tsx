"use client";

import { Check, X } from "lucide-react";

import { usePasswordRules } from "@/shared/hooks/use-password-rules";
import { cn } from "@/shared/lib/utils";

/**
 * The live rule checklist under every new-password field. Rules come from
 * `GET /password-policy`; the server checks again and its 422 texts win.
 */
export function PasswordChecklist({ value, className }: { value: string; className?: string }) {
  const rules = usePasswordRules();
  return (
    <ul className={cn("mt-2 grid gap-1 text-xs sm:grid-cols-2", className)} aria-label="Password requirements">
      {rules.map((rule) => {
        const ok = rule.test(value);
        return (
          <li
            key={rule.id}
            className={cn("flex items-center gap-1.5", ok ? "text-success" : "text-muted-foreground")}
          >
            {ok ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
            <span>
              {rule.label}
              <span className="sr-only">{ok ? " — done" : " — missing"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
