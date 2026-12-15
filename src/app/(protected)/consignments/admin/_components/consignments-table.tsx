"use client";

import Link from "next/link";
import { Eye, MoreHorizontal, Package, Pencil, RefreshCw, Trash2 } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Card } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { optionLabel, useMetaOptions } from "@/shared/hooks/use-meta-options";
import { cn } from "@/shared/lib/utils";

import type { ConsignmentListItem } from "../types";
import { StatusBadge, UrgencyBadge } from "./status-badges";

/**
 * The consignment list.
 *
 * Seven columns do not fit a phone, and sideways scrolling would push the
 * actions — the thing people came for — off screen. So Customer, From, To and
 * Ship date drop out below their breakpoints and restack under the tracking id,
 * where nothing is lost.
 */

/** Tighter gutters below `sm`, so the visible columns fit a 375px screen. */
const TABLE_DENSITY = "[&_td]:px-2 [&_th]:px-2 sm:[&_td]:px-4 sm:[&_th]:px-4";

const COLUMNS = 7;

/** The tracking reference, under whichever key this response used. */
export function trackingId(item: ConsignmentListItem): string {
  return item.request_tracking_id || item.tracking_number || `#${item.id}`;
}

/** The customer name, from whichever of three shapes the API used. */
export function customerName(item: ConsignmentListItem): string {
  if (typeof item.customer === "string" && item.customer.trim()) {
    return item.customer.trim();
  }
  if (item.customer && typeof item.customer === "object" && item.customer.name) {
    return item.customer.name;
  }
  return item.customer_name?.trim() || "—";
}

export function place(city?: string | null, country?: string | null): string {
  const parts = [city?.trim(), country?.trim()].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "—";
}

/** Whether a row currently has anywhere to move to. */
export function hasNextStatuses(consignment: ConsignmentListItem): boolean {
  return Array.isArray(consignment.next_statuses) && consignment.next_statuses.length > 0;
}

export interface ConsignmentsTableProps {
  consignments: ConsignmentListItem[];
  onDelete: (consignment: ConsignmentListItem) => void;
  /** Opens Update Status for a row — offered only where `next_statuses` is non-empty. */
  onUpdateStatus: (consignment: ConsignmentListItem) => void;
  canUpdate: boolean;
  canDelete: boolean;
  canUpdateStatus: boolean;
  /** The row whose delete is in flight, if any. */
  deletingId?: number | null;
}

export function ConsignmentsTable({
  consignments,
  // Edit and delete are commented out in the action cell below; the props stay
  // on the interface so restoring them is uncommenting, not re-plumbing.
  onDelete,
  canUpdate,
  canDelete,
  onUpdateStatus,
  canUpdateStatus,
  deletingId,
}: ConsignmentsTableProps) {
  // The rows carry codes (`URGENT`); `/meta` carries the words to show for
  // them. One cached query serves every row.
  const { urgencyOptions } = useMetaOptions();

  return (
    <div className="overflow-hidden">
      <Table className={TABLE_DENSITY}>
        <TableHeader>
          <TableRow className="bg-card hover:bg-transparent">
            <TableHead sticky="left">Tracking ID</TableHead>
            <TableHead className="hidden lg:table-cell">Customer</TableHead>
            <TableHead className="hidden xl:table-cell">From</TableHead>
            <TableHead className="hidden md:table-cell">To</TableHead>
            <TableHead className="hidden sm:table-cell">Ship date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead sticky="right" className="text-right">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {consignments.length === 0 ? (
            <TableEmpty colSpan={COLUMNS}>
              No consignments match your search.
            </TableEmpty>
          ) : null}

          {consignments.map((consignment) => {
            const from = place(
              consignment.sender?.sender_city,
              consignment.sender?.sender_country,
            );
            const to = place(
              consignment.receiver?.receiver_city,
              consignment.receiver?.receiver_country,
            );
            const boxes = consignment.no_of_boxes ?? 0;

            return (
              <TableRow
                key={consignment.id}
                // `bg-card` so the pinned action cell has something opaque to
                // inherit — without it the scrolled rows show through.
                className={cn(
                  "bg-card",
                  deletingId === consignment.id && "opacity-50",
                )}
              >
                <TableCell sticky="left" className="max-w-40 sm:max-w-none">
                  <Link
                    href={`/consignments/admin/${consignment.id}`}
                    className="truncate font-medium text-foreground hover:text-primary hover:underline"
                  >
                    {trackingId(consignment)}
                  </Link>

                  {/* Carries the dropped columns on small screens. */}
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                    <Package aria-hidden className="size-3 shrink-0" />
                    {consignment.package_type || "—"}
                    {boxes > 0 ? ` · ${boxes} box${boxes === 1 ? "" : "es"}` : ""}
                  </p>
                  <p className="truncate text-xs text-muted-foreground md:hidden">
                    {from} → {to}
                  </p>
                </TableCell>

                <TableCell className="hidden max-w-40 truncate text-muted-foreground lg:table-cell">
                  {customerName(consignment)}
                </TableCell>
                <TableCell className="hidden text-muted-foreground xl:table-cell">
                  {from}
                </TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">
                  {to}
                </TableCell>
                <TableCell className="hidden whitespace-nowrap text-muted-foreground sm:table-cell">
                  {consignment.ship_date || "—"}
                </TableCell>

                <TableCell>
                  <div className="flex flex-col items-start gap-1">
                    <StatusBadge status={consignment.status} />
                    <UrgencyBadge
                      urgency={
                        optionLabel(urgencyOptions, consignment.urgency) ||
                        consignment.urgency
                      }
                    />
                  </div>
                </TableCell>

                <TableCell sticky="right" className="text-right">
                  <div className="flex items-center justify-end gap-0.5">
                    <Button variant="ghost" size="icon-sm" asChild>
                      <Link
                        href={`/consignments/admin/${consignment.id}`}
                        aria-label={`View ${trackingId(consignment)}`}
                      >
                        <Eye className="size-4" />
                      </Link>
                    </Button>

                    {/* Only while the workflow allows a transition — an empty or
                        missing next_statuses means there is nowhere to go. */}
                    {canUpdateStatus && hasNextStatuses(consignment) && consignment.can_update_status ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onUpdateStatus(consignment)}
                        aria-label={`Update status of ${trackingId(consignment)}`}
                        className="text-muted-foreground hover:bg-emerald-50 hover:text-emerald-700"
                      >
                        <RefreshCw className="size-4" />
                      </Button>
                    ) : null}

                    {/* Phones: Edit and Delete move into "More" so the pinned
                        Actions column stays narrow; View and Update status stay
                        one tap. From sm up every action is its own button. */}
                    {canUpdate ? (
                      <Button variant="ghost" size="icon-sm" asChild className="hidden sm:inline-flex">
                        <Link
                          href={`/consignments/admin/${consignment.id}/edit`}
                          aria-label={`Edit ${trackingId(consignment)}`}
                        >
                          <Pencil className="size-4" />
                        </Link>
                      </Button>
                    ) : null}

                    {canDelete ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onDelete(consignment)}
                        disabled={deletingId === consignment.id}
                        aria-label={`Delete ${trackingId(consignment)}`}
                        className="hidden text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:inline-flex"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    ) : null}

                    {canUpdate || canDelete ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="sm:hidden"
                            aria-label={`More actions for ${trackingId(consignment)}`}
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {canUpdate ? (
                            <DropdownMenuItem asChild>
                              <Link href={`/consignments/admin/${consignment.id}/edit`}>
                                <Pencil className="size-4" aria-hidden />
                                Edit
                              </Link>
                            </DropdownMenuItem>
                          ) : null}
                          {canDelete ? (
                            <DropdownMenuItem
                              onSelect={() => onDelete(consignment)}
                              disabled={deletingId === consignment.id}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="size-4" aria-hidden />
                              Delete
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

/** The same column rhythm with the cells blanked, so the page does not jump. */
export function ConsignmentsTableSkeleton() {
  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-border p-4">
        <Skeleton className="h-10 w-full sm:max-w-sm" />
      </div>
      <div className="space-y-3 p-4">
        {Array.from({ length: 6 }).map((_, row) => (
          <div key={row} className="flex items-center gap-4">
            <Skeleton className="h-5 flex-1" />
            <Skeleton className="hidden h-5 w-32 sm:block" />
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-8 w-20" />
          </div>
        ))}
      </div>
    </Card>
  );
}
