import type { Metadata } from "next";

import { RequirePermission } from "@/shared/auth/require-permission";
import { PageHeader } from "@/shared/components/page-header";

import { OUTSTANDING_REPORT_PERMISSIONS } from "./permissions";
import { OutstandingReportView } from "./_components/outstanding-report-view";

export const metadata: Metadata = { title: "Outstanding Report" };

export default function OutstandingReportPage() {
  return (
    <RequirePermission anyOf={OUTSTANDING_REPORT_PERMISSIONS}>
      <PageHeader
        title="Outstanding Report"
        description="Billed, collected, and outstanding balances for a date range, by account."
      />
      <OutstandingReportView />
    </RequirePermission>
  );
}
