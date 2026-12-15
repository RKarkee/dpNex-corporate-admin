"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";

import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { ConfirmDialog } from "@/shared/components/ui/confirm-dialog";

import { useCancelPaymentSubmission, usePaymentSubmissions } from "../../_hooks/use-payment-submissions";
import { formatInvoiceAmount, formatInvoiceDate } from "../../_lib/format-invoice";
import type { PaymentSubmission } from "../../services/payment-submission.service";

const BADGE: Record<string, "warning" | "outline" | "destructive" | "success"> = {
  PENDING: "warning",
  CONFIRMED: "success",
  REJECTED: "destructive",
  CANCELLED: "outline",
};

const CHANNEL_LABEL: Record<string, string> = {
  BANK_TRANSFER: "Bank transfer",
  QR: "QR",
  CHEQUE: "Cheque",
};

/**
 * "Payments you reported" under a bill (QA FE-152): each report with its
 * state, the reason when DPNEX rejected it, and Withdraw while it waits.
 * Hidden when there are none.
 */
export function PaymentSubmissionsCard({
  invoiceId,
  canWithdraw,
}: {
  invoiceId: number | string;
  canWithdraw: boolean;
}) {
  const query = usePaymentSubmissions(invoiceId);
  const cancel = useCancelPaymentSubmission(invoiceId);
  const [pending, setPending] = React.useState<PaymentSubmission | null>(null);

  const items = query.data ?? [];
  if (query.isPending || query.isError || items.length === 0) return null;

  return (
    <Card>
      <CardContent className="space-y-3 py-5">
        <h3 className="text-base font-semibold text-foreground">Payments you reported</h3>
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-0.5">
                <p className="font-medium text-foreground">
                  {formatInvoiceAmount(item.amount, item.currency)}
                  <span className="font-normal text-muted-foreground">
                    {" "}· {CHANNEL_LABEL[item.payment_channel] ?? item.payment_channel}
                    {item.transaction_id ? ` · ${item.transaction_id}` : ""}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Paid {formatInvoiceDate(item.payment_date)}
                  {item.bank_name ? ` · ${item.bank_name}` : ""}
                  {item.instrument_number ? ` · cheque ${item.instrument_number}` : ""}
                </p>
                {item.status === "REJECTED" && item.review_note ? (
                  <p className="text-xs text-destructive">Reason: {item.review_note}</p>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge variant={BADGE[item.status] ?? "outline"}>
                  {item.status_label?.trim() || item.status}
                </Badge>
                {canWithdraw && item.status === "PENDING" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={cancel.isPending}
                    onClick={() => setPending(item)}
                  >
                    {cancel.isPending && cancel.variables === item.id ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : null}
                    Withdraw
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </CardContent>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title="Withdraw this payment report?"
        description={
          pending
            ? `${formatInvoiceAmount(pending.amount, pending.currency)} reported on ${formatInvoiceDate(pending.payment_date)}. DPNEX will no longer check it.`
            : undefined
        }
        confirmLabel="Withdraw report"
        onConfirm={async () => {
          if (!pending) return;
          await cancel.mutateAsync(pending.id);
          setPending(null);
        }}
      />
    </Card>
  );
}
