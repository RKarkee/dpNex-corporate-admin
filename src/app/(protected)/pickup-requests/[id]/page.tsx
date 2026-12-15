"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Ban } from "lucide-react";

import { canAny } from "@/shared/auth/permissions";
import { RequirePermission } from "@/shared/auth/require-permission";
import { useOptionalSession } from "@/shared/auth/session-context";
import { ActivityLog } from "@/shared/components/activity-log";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/components/ui/button";

import { usePickupRequest } from "../_hooks/use-pickup-request";
import {
  PICKUP_CANCEL_PERMISSIONS,
  PICKUP_CANCELLABLE_STATUSES,
  PICKUP_VIEW_PERMISSIONS,
} from "../permissions";
import { CancelPickupDialog } from "./_components/cancel-pickup-dialog";
import {
  PickupDetail,
  PickupDetailSkeleton,
} from "./_components/pickup-detail";
import { PickupNotFound } from "./_components/pickup-not-found";

export default function PickupRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Next 15+ hands params in as a promise; `use()` unwraps it during render.
  const { id } = React.use(params);

  // Guarded outside the component that fetches, so no 403 call is made.
  return (
    <RequirePermission anyOf={PICKUP_VIEW_PERMISSIONS}>
      <PickupRequestDetail id={id} />
    </RequirePermission>
  );
}

function PickupRequestDetail({ id }: { id: string }) {
  const query = usePickupRequest(id);
  const pickup = query.data;
  const user = useOptionalSession();
  const [cancelling, setCancelling] = React.useState(false);
  const canCancel =
    pickup !== undefined &&
    canAny(user, PICKUP_CANCEL_PERMISSIONS) &&
    PICKUP_CANCELLABLE_STATUSES.includes(String(pickup.status).toUpperCase());

  if (query.isError && !pickup) return <PickupNotFound />;

  return (
    <>
      <PageHeader
        title={pickup?.pickup_no ?? "Pickup request"}
        description="When the van is coming, what it is collecting, and where the request has got to."
        actions={
          <>
            <Button variant="outline" asChild className="flex-1 sm:flex-none">
              <Link href="/pickup-requests">
                <ArrowLeft className="size-4" />
                Back
              </Link>
            </Button>
            {canCancel ? (
              <Button
                variant="destructive"
                className="flex-1 sm:flex-none"
                onClick={() => setCancelling(true)}
              >
                <Ban className="size-4" />
                Cancel pickup
              </Button>
            ) : null}
          </>
        }
      />

      {query.isPending || !pickup ? (
        <PickupDetailSkeleton />
      ) : (
        <div className="space-y-5">
          <PickupDetail pickup={pickup} />
          <ActivityLog path={`/corporate/pickuprequests/${pickup.id}`} />
          <CancelPickupDialog
            open={cancelling}
            onOpenChange={setCancelling}
            pickupId={pickup.id}
            pickupNo={pickup.pickup_no ?? `#${pickup.id}`}
          />
        </div>
      )}
    </>
  );
}
