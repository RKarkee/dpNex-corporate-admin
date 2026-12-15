import type { Metadata } from "next";

import { RequirePermission } from "@/shared/auth/require-permission";
import { PageHeader } from "@/shared/components/page-header";

import { CUSTOMER_REPORT_PERMISSIONS } from "./permissions";
import { CustomerReportView } from "./_components/customer-report-view";

export const metadata: Metadata = { title: "Customer Report" };

export default function CustomerReportPage() {
  return (
    <RequirePermission anyOf={CUSTOMER_REPORT_PERMISSIONS}>
      <PageHeader
        title="Customer Report"
        description="Customer and lead volumes for a date range, with a classification breakdown and per-customer activity."
      />
      <CustomerReportView />
    </RequirePermission>
  );
}
