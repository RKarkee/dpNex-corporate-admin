"use client";

import { Loader2 } from "lucide-react";

import { formatCountdown } from "@/shared/hooks/use-countdown";
import { cn } from "@/shared/lib/utils";

/**
 * "Send the code again" / "Send again in 0:59" — plain text in the primary
 * colour, paler while it waits. The countdown belongs to the screen, seeded
 * from `resend_available_in` and restarted from `retry_after` on a 429.
 */
export function ResendButton({
  seconds,
  onResend,
  pending,
  disabled,
  label = "Send the code again",
  className,
}: {
  seconds: number;
  onResend: () => void;
  pending?: boolean;
  disabled?: boolean;
  label?: string;
  className?: string;
}) {
  const waiting = seconds > 0;
  return (
    <button
      type="button"
      onClick={onResend}
      disabled={waiting || pending || disabled}
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-60 disabled:no-underline",
        className,
      )}
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : null}
      {waiting ? `Send again in ${formatCountdown(seconds)}` : label}
    </button>
  );
}
