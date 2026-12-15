"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Banknote, Download, Loader2 } from "lucide-react";

import { RequirePermission } from "@/shared/auth/require-permission";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/components/ui/button";

import { useDownloadInvoicePdf } from "../_hooks/use-download-invoice-pdf";
import { useInvoicePermissions } from "../_hooks/use-invoice-permissions";
import { useInvoice } from "../_hooks/use-invoice";
import {
  InvoiceDetail,
  InvoiceDetailSkeleton,
} from "./_components/invoice-detail";
import { InvoiceNotFound } from "./_components/invoice-not-found";
import { PaymentSubmissionsCard } from "./_components/payment-submissions-card";
import { ReportPaymentDialog } from "./_components/report-payment-dialog";
import { INVOICE_PERMISSIONS } from "../permissions";

/** Guarded by `view_billing`; Download PDF additionally needs `print_billing`. */
export default function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Next 15+ hands params in as a promise; `use()` unwraps it during render.
  const { id } = React.use(params);

  const query = useInvoice(id);
  const invoice = query.data;
  const downloadPdf = useDownloadInvoicePdf();
  const { canPrint, canReportPayment } = useInvoicePermissions();
  const [reporting, setReporting] = React.useState(false);
  // QA FE-152: offered while the bill still owes something.
  const canReportThis =
    canReportPayment && invoice !== undefined && Number(invoice.amounts?.outstanding) > 0;

  if (query.isError && !invoice) return <InvoiceNotFound />;

  return (
    <RequirePermission permission={INVOICE_PERMISSIONS.view}>
      <PageHeader
        title={invoice?.invoice_no ?? "Invoice"}
        description="Details for this billing invoice."
        actions={
          <>
            <Button variant="outline" asChild className="flex-1 sm:flex-none">
              <Link href="/billing/invoices">
                <ArrowLeft className="size-4" />
                Back
              </Link>
            </Button>

            {canReportThis ? (
              <Button
                variant="outline"
                className="flex-1 sm:flex-none"
                onClick={() => setReporting(true)}
              >
                <Banknote className="size-4" aria-hidden />
                I have paid this
              </Button>
            ) : null}

            {canPrint ? (
              <Button
                className="flex-1 sm:flex-none"
                disabled={!invoice || downloadPdf.isPending}
                onClick={() =>
                  invoice &&
                  downloadPdf.mutate({
                    id: invoice.id,
                    invoiceNo: invoice.invoice_no,
                  })
                }
              >
                {downloadPdf.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Download className="size-4" />
                )}
                Download PDF
              </Button>
            ) : null}
          </>
        }
      />

      {query.isLoading || !invoice ? (
        <InvoiceDetailSkeleton />
      ) : (
        <div className="space-y-5">
          <InvoiceDetail invoice={invoice} />
          <PaymentSubmissionsCard invoiceId={invoice.id} canWithdraw={canReportPayment} />
          <ReportPaymentDialog
            open={reporting}
            onOpenChange={setReporting}
            invoiceId={invoice.id}
            invoiceNo={invoice.invoice_no}
            currency={invoice.currency}
            outstanding={String(invoice.amounts?.outstanding ?? "0")}
          />
        </div>
      )}
    </RequirePermission>
  );
}
