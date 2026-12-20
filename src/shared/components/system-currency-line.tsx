import { cn } from "@/shared/lib/utils";

/**
 * UAT007: the quote in the system currency (NPR), exactly as the API converted
 * it (`in_system_currency`). Shows nothing when there is no approved exchange
 * rate that day. Never calculated here.
 */
export function SystemCurrencyLine({ value, className }: { value: unknown; className?: string }) {
  const converted = value as { currency?: string; total_amount?: string | number; rate_date?: string } | null | undefined;
  if (!converted?.currency || converted.total_amount == null || converted.total_amount === "") return null;
  const amount = Number(converted.total_amount);
  const text = Number.isFinite(amount)
    ? amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : String(converted.total_amount);
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      <span className="font-medium tabular-nums">
        ≈ {converted.currency} {text}
      </span>
      <span className="block">
        {converted.rate_date ? `At the rate of ${converted.rate_date}. ` : ""}The bill uses the rate of its own day.
      </span>
    </p>
  );
}
