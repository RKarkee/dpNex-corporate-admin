import { Suspense } from "react";
import type { Metadata } from "next";

import { RequirePermission } from "@/shared/auth/require-permission";
import { PageHeader } from "@/shared/components/page-header";

import { NewPickupButton } from "./_components/new-pickup-button";
import { PickupsTableSkeleton } from "./_components/pickups-table";
import { PickupsView } from "./_components/pickups-view";
import { PICKUP_VIEW_PERMISSIONS } from "./permissions";

export const metadata: Metadata = {
  title: "Pickup Requests",
};

/**
 * Needs one of `PICKUP_VIEW_PERMISSIONS`: the list API answers 403 without
 * (QA FE-113).
 *
 * Suspense: the view reads its filters from the URL (`useSearchParams`).
 */
export default function PickupRequestsPage() {
  return (
    <RequirePermission anyOf={PICKUP_VIEW_PERMISSIONS}>
      <PageHeader
        title="Pickup Requests"
        description="Vans booked to collect consignments that are ready to go."
        actions={<NewPickupButton />}
      />
      <Suspense fallback={<PickupsTableSkeleton />}>
        <PickupsView />
      </Suspense>
    </RequirePermission>
  );
}
