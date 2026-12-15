import type { Metadata } from "next";

import { RequirePermission } from "@/shared/auth/require-permission";
import { PageHeader } from "@/shared/components/page-header";

import { BILLING_REPORT_PERMISSIONS } from "./permissions";
import { BillingReportView } from "./_components/billing-report-view";

export const metadata: Metadata = { title: "Billing Report" };

export default function BillingReportPage() {
  return (
    <RequirePermission anyOf={BILLING_REPORT_PERMISSIONS}>
      <PageHeader
        title="Billing Report"
        description="Invoicing, collections, and adjustments for a date range."
      />
      <BillingReportView />
    </RequirePermission>
  );
}
