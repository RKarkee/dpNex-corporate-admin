"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Truck, TriangleAlert } from "lucide-react";

import { isApiError } from "@/shared/api/errors";
import { EmptyState } from "@/shared/components/empty-state";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Pagination } from "@/shared/components/ui/pagination";

import { usePickupRequests } from "../_hooks/use-pickup-requests";
import {
  buildPickupListQuery,
  countPickupFilters,
  EMPTY_PICKUP_FILTERS,
  parsePickupListState,
  toPickupApiFilters,
  type PickupListState,
} from "../lib/pickup-params";
import { NewPickupButton } from "./new-pickup-button";
import { PickupFilters } from "./pickup-filters";
import { PickupsTable, PickupsTableSkeleton } from "./pickups-table";

/**
 * The pickup list: filters, table, pagination, and the states it can be in.
 *
 * Filters, page and rows per page live in the URL, so a filtered list can be
 * shared and survives a reload (same as the approval and ticket lists).
 */
export function PickupsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const state = parsePickupListState(searchParams);
  const { filters, page, perPage } = state;

  const go = (next: PickupListState) => {
    const query = buildPickupListQuery(next);
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };
  const apiFilters = React.useMemo(() => toPickupApiFilters(filters), [filters]);

  const { data, isPending, isError, error, isFetching, refetch } =
    usePickupRequests(page, perPage, apiFilters);

  const items = data?.items ?? [];
  const filtering = countPickupFilters(filters) > 0;

  const filterBar = (
    <PickupFilters
      value={filters}
      onChange={(next) => go({ filters: next, page: 1, perPage })}
      onReset={() => go({ filters: EMPTY_PICKUP_FILTERS, page: 1, perPage })}
      perPage={perPage}
      onPerPageChange={(next) => go({ filters, page: 1, perPage: next })}
    />
  );

  if (isPending) return <PickupsTableSkeleton />;

  if (isError) {
    return (
      <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
          <TriangleAlert className="size-6" strokeWidth={2} />
        </span>
        <h3 className="mt-4 text-base font-semibold text-foreground">
          Could not load pickup requests
        </h3>
        {/* `ApiError.message` is already sanitised; a raw upstream body would
            leak stack traces at 5xx. */}
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
          {isApiError(error)
            ? error.message
            : "Something went wrong. Please try again."}
        </p>
        <Button variant="outline" className="mt-6" onClick={() => void refetch()}>
          Try again
        </Button>
      </Card>
    );
  }

  if (items.length === 0 && !filtering) {
    return (
      <EmptyState
        icon={Truck}
        title="No open pickups"
        description="Book a van for consignments that are ready to collect. Completed and cancelled pickups are hidden until you show them."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <NewPickupButton />
            <Button
              variant="outline"
              onClick={() =>
                go({ filters: { ...filters, include_closed: "true" }, page: 1, perPage })
              }
            >
              Show completed and cancelled
            </Button>
          </div>
        }
      />
    );
  }

  return (
    <Card>
      <CardContent className="p-0">
        {filterBar}
        {/* Dimmed rather than swapped for a skeleton: on a page change the old
            rows are still meaningful, and replacing them makes the page
            flicker. */}
        <div className={isFetching ? "opacity-60 transition-opacity" : undefined}>
          {items.length === 0 ? (
            <p className="px-4 py-12 text-center text-sm text-muted-foreground">
              No pickups match these filters.
            </p>
          ) : (
            <PickupsTable pickups={items} />
          )}
        </div>

        <div className="border-t border-border px-4">
          <Pagination
            meta={data.meta}
            onPageChange={(next) => go({ filters, page: next, perPage })}
            disabled={isFetching}
          />
        </div>
      </CardContent>
    </Card>
  );
}
