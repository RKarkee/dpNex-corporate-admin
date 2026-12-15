"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { FileBarChart, PackagePlus, Search, Truck } from "lucide-react";

import { canAny } from "@/shared/auth/permissions";
import { useOptionalSession } from "@/shared/auth/session-context";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";

import { CONSIGNMENT_PERMISSIONS } from "../../consignments/request/permissions";
import { PICKUP_VIEW_PERMISSIONS } from "../../pickup-requests/permissions";
import { RATE_TRACK_PAGE_PERMISSIONS } from "../../rate-track/permissions";
import { SUMMARY_REPORT_PERMISSIONS } from "../../reports/summary/permissions";

interface QuickAction {
  label: string;
  href: string;
  icon: LucideIcon;
  variant: "default" | "outline" | "crimson" | "orange";
  /** Holding any one shows the action; absent means every signed-in user. */
  anyPermission?: string[];
}

/**
 * Shortcuts to the pages a corporate user opens most (QA NAV-002: they used to
 * do nothing). Each uses the same permission check as the page it opens, so a
 * button never leads to a refusal.
 */
const ACTIONS: QuickAction[] = [
  {
    label: "New shipment",
    href: "/consignments/request/create",
    icon: PackagePlus,
    variant: "default",
    anyPermission: CONSIGNMENT_PERMISSIONS.create,
  },
  {
    label: "Check rate / Track",
    href: "/rate-track",
    icon: Search,
    variant: "outline",
    anyPermission: RATE_TRACK_PAGE_PERMISSIONS,
  },
  {
    label: "Summary report",
    href: "/reports/summary",
    icon: FileBarChart,
    variant: "crimson",
    anyPermission: SUMMARY_REPORT_PERMISSIONS,
  },
  {
    label: "Request a pickup",
    href: "/pickup-requests",
    icon: Truck,
    variant: "orange",
    anyPermission: PICKUP_VIEW_PERMISSIONS,
  },
];

export function QuickActions() {
  const user = useOptionalSession();
  const actions = ACTIONS.filter(
    (action) => !action.anyPermission || canAny(user, action.anyPermission),
  );

  if (actions.length === 0) return null;

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold tracking-tight text-foreground">
        Quick Actions
      </h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {actions.map((action) => (
          <Button key={action.href} asChild variant={action.variant} size="lg">
            <Link href={action.href}>
              <action.icon className="size-4" aria-hidden />
              {action.label}
            </Link>
          </Button>
        ))}
      </div>
    </Card>
  );
}
