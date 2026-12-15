import type { Metadata } from "next";

import { RequirePermission } from "@/shared/auth/require-permission";
import { PageHeader } from "@/shared/components/page-header";

import { DashboardView } from "./_components/dashboard-view";
import { DASHBOARD_PERMISSIONS } from "./permissions";
import { QuickActions } from "./_components/quick-actions";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <RequirePermission anyOf={DASHBOARD_PERMISSIONS}>
      <PageHeader
        title="Cargo Management Dashboard"
        description="Welcome to your DpNEx cargo management system"
      />
      {/* Quick actions first: the shortcuts are what most visits come for,
          so they sit above the date filter and the figures. */}
      <div className="mb-5 empty:hidden">
        <QuickActions />
      </div>
      <DashboardView />
    </RequirePermission>
  );
}
