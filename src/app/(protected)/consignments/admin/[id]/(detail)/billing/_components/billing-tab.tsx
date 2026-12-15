"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarRange, FileDown, Loader2, Receipt, Search } from "lucide-react";

import { EmptyState } from "@/shared/components/empty-state";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Pagination } from "@/shared/components/ui/pagination";

import { useInvoicePermissions } from "@/app/(protected)/billing/invoices/_hooks/use-invoice-permissions";

import { useConsignmentInvoices } from "../_hooks/use-consignment-invoices";
import { useDownloadConsignmentProforma } from "../_hooks/use-download-consignment-proforma";
import type { Invoice } from "../types";
import { InvoicesErrorState } from "./invoices-error-state";
import { InvoicesTable, InvoicesTableSkeleton } from "./invoices-table";

const PER_PAGE = 10;

/** Does this row match what was typed? Mirrors `InvoicesView`'s `matches`. */
function matches(invoice: Invoice, term: string): boolean {
  const haystack: string[] = [invoice.invoice_no, invoice.status_label];
  return haystack.some((value) => value.toLowerCase().includes(term));
}

/**
 * The Billing tab: this consignment's own bills.
 *
 * Lists `/corporate/consignments/{id}/billings`. "View bill" opens its own
 * page (`/consignments/admin/{id}/billing/{invoiceId}`) — a bill is a document
 * to read or print.
 *
 * No per-consignment summary or statement: `…/billings/summary` and
 * `…/billings/statement` do not exist (QA FE-146, 404). A statement is of the
 * whole account, so the button opens the account statement page, which uses
 * `GET /corporate/billing/statement`.
 */
export function BillingTab({ consignmentId }: { consignmentId: string }) {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const { canViewStatement, canPrint } = useInvoicePermissions();
  const proforma = useDownloadConsignmentProforma(consignmentId);

  const { data, isPending, isError, error, isFetching, refetch } = useConsignmentInvoices(
    consignmentId,
    page,
    PER_PAGE,
  );

  const term = search.trim().toLowerCase();

  // Filtered in the browser, over the rows this page already returned — same
  // choice `InvoicesView` makes for the corporate-wide list.
  const visible = React.useMemo(() => {
    const items = data?.items ?? [];
    return term ? items.filter((invoice) => matches(invoice, term)) : items;
  }, [data?.items, term]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-semibold text-foreground">Billing</h3>
          <p className="text-sm text-muted-foreground">
            Invoices billed against this consignment.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          {canPrint ? (
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              disabled={proforma.isPending}
              onClick={() => proforma.mutate()}
              title="A draft bill of this shipment's charges as of today"
            >
              {proforma.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <FileDown className="size-4" aria-hidden />
              )}
              Download proforma
            </Button>
          ) : null}
          {canViewStatement ? (
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <Link href="/billing/invoices/statement">
                <CalendarRange className="size-4" aria-hidden />
                Account statement
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {isPending ? (
        <InvoicesTableSkeleton />
      ) : isError ? (
        <InvoicesErrorState error={error} onRetry={() => void refetch()} />
      ) : data.items.length === 0 && !term ? (
        <EmptyState
          icon={Receipt}
          title="No invoices yet"
          description="Invoices billed against this consignment will appear here once they are issued."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="border-b border-border p-4">
              <div className="relative w-full sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search invoices…"
                  aria-label="Search invoices"
                  className="h-10 pl-9"
                />
              </div>
            </div>

            <div className={isFetching ? "opacity-60 transition-opacity" : undefined}>
              <InvoicesTable consignmentId={consignmentId} invoices={visible} />
            </div>

            <div className="border-t border-border px-4">
              <Pagination
                meta={
                  term
                    ? {
                        page: 1,
                        pageCount: 1,
                        perPage: visible.length,
                        total: visible.length,
                        from: visible.length === 0 ? null : 1,
                        to: visible.length === 0 ? null : visible.length,
                      }
                    : data.meta
                }
                onPageChange={setPage}
                disabled={isFetching}
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
