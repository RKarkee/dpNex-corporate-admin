import { Card } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";

export type StatTone = "navy" | "crimson" | "orange";

const toneClass: Record<StatTone, string> = {
  navy: "text-primary",
  crimson: "text-brand-crimson",
  orange: "text-brand-orange",
};

interface StatCardProps {
  label: string;
  value: string | number;
  hint: string;
  tone?: StatTone;
}

export function StatCard({ label, value, hint, tone = "navy" }: StatCardProps) {
  return (
    // `@container` + `min-w-0`: the number sizes to the card's own width, not
    // the screen's, so a long amount ("NPR 12,345,678.90") never spills out of
    // a narrow card (5 across on wide screens). As a last resort it wraps.
    <Card className="@container min-w-0 p-5 sm:p-6">
      <p className={cn("text-sm font-semibold", toneClass[tone])}>{label}</p>
      <p
        className="mt-3 text-2xl leading-tight font-bold tracking-tight text-foreground tabular-nums [overflow-wrap:anywhere] @min-[15rem]:text-3xl @min-[19rem]:mt-4 @min-[19rem]:text-4xl"
        title={typeof value === "string" ? value : String(value)}
      >
        {value}
      </p>
      <p className="mt-3 text-sm text-muted-foreground">{hint}</p>
    </Card>
  );
}
