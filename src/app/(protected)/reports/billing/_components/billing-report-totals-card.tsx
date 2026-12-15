import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { formatTileValue } from "../_lib/format-tile";
import type { BillingReportTotals } from "../types";

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-4 py-2 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 text-right font-semibold tabular-nums text-foreground [overflow-wrap:anywhere]">
        {value}
      </span>
    </div>
  );
}

export function BillingReportTotalsCard({ totals }: { totals: BillingReportTotals }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Totals</CardTitle>
      </CardHeader>
      <CardContent className="divide-y divide-border/70 pt-0">
        <SummaryRow label="Bills" value={formatTileValue(totals.invoice_count, "integer")} />
        <SummaryRow label="Gross" value={formatTileValue(totals.gross_amount, "currency")} />
        <SummaryRow label="Discount" value={formatTileValue(totals.discount_amount, "currency")} />
        <SummaryRow label="Tax" value={formatTileValue(totals.tax_amount, "currency")} />
        <SummaryRow label="Net billed" value={formatTileValue(totals.net_amount, "currency")} />
        <SummaryRow label="Adjustments" value={formatTileValue(totals.adjustments_amount, "currency")} />
        <SummaryRow label="Advance received" value={formatTileValue(totals.advance_amount, "currency")} />
        <SummaryRow label="Payable" value={formatTileValue(totals.billed_amount, "currency")} />
        <SummaryRow label="Collected" value={formatTileValue(totals.collected_amount, "currency")} />
        <SummaryRow label="Outstanding" value={formatTileValue(totals.outstanding_amount, "currency")} />
      </CardContent>
    </Card>
  );
}
