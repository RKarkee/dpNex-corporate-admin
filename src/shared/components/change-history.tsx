"use client";

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { History, TriangleAlert } from "lucide-react";

import { isApiError } from "@/shared/api/errors";
import { privateApiClient } from "@/shared/api/private-client";
import type { PageMeta } from "@/shared/api/types";
import { EmptyState } from "@/shared/components/empty-state";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Pagination } from "@/shared/components/ui/pagination";
import { Skeleton } from "@/shared/components/ui/skeleton";

/**
 * The "Changes" tab (UAT022, UAT023): who changed what on a shipment or a
 * booking request, newest first. API: GET /corporate/consignments/{id}/changes
 * and /corporate/consignmentrequests/{id}/changes (`page`, `per_page`).
 * DPNEX staff come back as "DPNEX", and internal fields (agent, costs) are
 * never sent to this portal.
 */

interface ChangeField {
  field: string;
  label: string;
  old: unknown;
  new: unknown;
}

interface ChangeEntry {
  id: number;
  at: string;
  /** created | updated | deleted */
  event: string;
  /** shipment | box | item | document */
  part: string;
  part_reference: string | null;
  changed_by: { id: number | null; name: string; is_staff: boolean } | null;
  changes: ChangeField[];
}

interface ChangesReply {
  changes?: ChangeEntry[];
  pagination?: { current_page: number; per_page: number; total: number; last_page: number };
}

const PER_PAGE = 20;

const EVENT_LABELS: Record<string, string> = {
  created: "Booked",
  updated: "Changed",
  deleted: "Removed",
};

const PART_LABELS: Record<string, string> = {
  shipment: "Shipment",
  box: "Box",
  item: "Item",
  document: "Document",
};

/** An old or new value as text; empty shown as "—". */
function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** UTC time in the user's own time. */
function formatAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ChangeHistory({
  endpoint,
}: {
  /** e.g. "/corporate/consignments/12/changes" */
  endpoint: string;
}) {
  const [page, setPage] = React.useState(1);

  const query = useQuery({
    queryKey: ["change-history", endpoint, page],
    queryFn: ({ signal }) =>
      privateApiClient.get<ChangesReply>(endpoint, {
        params: { page, per_page: PER_PAGE },
        signal,
      }),
    placeholderData: keepPreviousData,
    refetchOnMount: "always",
  });

  if (query.isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
          <TriangleAlert className="size-6" strokeWidth={2} aria-hidden />
        </span>
        <h3 className="mt-4 text-base font-semibold text-foreground">Could not load the changes</h3>
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
          {isApiError(query.error) ? query.error.message : "Something went wrong. Please try again."}
        </p>
        <Button variant="outline" className="mt-6" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </Card>
    );
  }

  const entries = query.data?.changes ?? [];
  const pagination = query.data?.pagination;
  const meta: PageMeta | undefined = pagination
    ? {
        page: pagination.current_page,
        pageCount: pagination.last_page,
        perPage: pagination.per_page,
        total: pagination.total,
        from: pagination.total ? (pagination.current_page - 1) * pagination.per_page + 1 : null,
        to: pagination.total
          ? Math.min(pagination.current_page * pagination.per_page, pagination.total)
          : null,
      }
    : undefined;

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold text-foreground">Changes</h3>
        <p className="text-sm text-muted-foreground">Who changed what, newest first</p>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={History}
          title="No changes yet"
          description="Every change to this booking will be listed here."
        />
      ) : (
        <>
          <ol className="space-y-3">
            {entries.map((entry) => {
              const part = PART_LABELS[entry.part] ?? entry.part;
              const what = entry.part_reference ? `${part} · ${entry.part_reference}` : part;
              return (
                <li key={entry.id}>
                  <Card className="p-4">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <Badge variant="outline">{EVENT_LABELS[entry.event] ?? entry.event}</Badge>
                      <span className="font-medium text-foreground">{what}</span>
                      <span className="text-muted-foreground">by {entry.changed_by?.name || "System"}</span>
                      <time className="ml-auto text-muted-foreground" dateTime={entry.at}>
                        {formatAt(entry.at)}
                      </time>
                    </div>
                    {entry.changes.length > 0 ? (
                      <dl className="mt-3 grid gap-1.5 text-sm">
                        {entry.changes.map((change) => (
                          <div
                            key={change.field}
                            className="grid grid-cols-1 gap-x-3 sm:grid-cols-[12rem_minmax(0,1fr)]"
                          >
                            <dt className="text-muted-foreground">{change.label}</dt>
                            <dd className="min-w-0 break-words text-foreground">
                              {entry.event === "created" ? (
                                show(change.new)
                              ) : (
                                <>
                                  <span className="text-muted-foreground line-through">{show(change.old)}</span>
                                  <span className="mx-1.5 text-muted-foreground" aria-label="changed to">
                                    →
                                  </span>
                                  <span>{show(change.new)}</span>
                                </>
                              )}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                  </Card>
                </li>
              );
            })}
          </ol>
          <Pagination meta={meta} onPageChange={setPage} disabled={query.isFetching} />
        </>
      )}
    </div>
  );
}
