"use client";

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";

import { privateApiClient } from "@/shared/api/private-client";
import { Card } from "@/shared/components/ui/card";
import { Pagination } from "@/shared/components/ui/pagination";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatDateTime } from "@/shared/lib/dates";

/**
 * A record's activity timeline from `GET …/{id}/logs` (Postman, 6 Oct):
 * `/corporate/pickuprequests/{id}/logs`, `/corporate/supporttickets/{id}/logs`.
 *
 * Two entry shapes exist. The pickup log sends `timestamp`, `action`,
 * `actor {name}` and `context {attributes, old}`; the others send
 * `performed_at`, `event`, `event_code`, `performed_by`, `remarks`. Both are
 * read here. The server decides what this user may see.
 */

interface RawLog {
  id?: number | string;
  timestamp?: string | null;
  performed_at?: string | null;
  action?: string | null;
  event?: string | null;
  event_code?: string | null;
  actor?: { name?: string | null } | null;
  performed_by?: { name?: string | null } | string | null;
  remarks?: string | null;
  context?: {
    attributes?: Record<string, unknown> | null;
    old?: Record<string, unknown> | null;
  } | null;
}

interface LogEntry {
  key: string;
  when: string | null;
  what: string;
  who: string | null;
  remarks: string | null;
  changes: { field: string; from: string; to: string }[];
}

const PER_PAGE = 15;

/** `"PICKED_UP"` / `"vehicle_type"` → `"Picked up"` / `"Vehicle type"`. */
function humanize(value: string): string {
  const text = value.replace(/_/g, " ").toLowerCase().trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  return typeof value === "string" && /^[A-Z_]+$/.test(value) ? humanize(value) : String(value);
}

/** Only fields a person reads; ids and housekeeping columns are left out. */
const CHANGE_FIELDS = new Set([
  "status",
  "vehicle_type",
  "pickup_date",
  "pickup_time",
  "priority",
  "category",
  "total_weight",
  "total_boxes",
]);

function toEntry(raw: RawLog, index: number): LogEntry {
  const performer = raw.actor?.name ?? (typeof raw.performed_by === "string" ? raw.performed_by : raw.performed_by?.name);
  const old = raw.context?.old ?? null;
  const now = raw.context?.attributes ?? null;
  const changes =
    old && now
      ? Object.keys(old)
          .filter((field) => CHANGE_FIELDS.has(field) && old[field] !== null && old[field] !== now[field])
          .map((field) => ({ field: humanize(field), from: show(old[field]), to: show(now[field]) }))
      : [];

  return {
    key: String(raw.id ?? index),
    when: raw.timestamp ?? raw.performed_at ?? null,
    what: raw.action?.trim() || raw.event?.trim() || (raw.event_code ? humanize(raw.event_code) : "Activity"),
    who: performer?.trim() || null,
    remarks: raw.remarks?.trim() || null,
    changes,
  };
}

export function ActivityLog({
  path,
  title = "Activity",
}: {
  /** The record's base path, e.g. `/corporate/pickuprequests/12`. */
  path: string;
  title?: string;
}) {
  const [page, setPage] = React.useState(1);

  const query = useQuery({
    queryKey: ["activity-log", path, page] as const,
    queryFn: ({ signal }) =>
      privateApiClient.paginated<RawLog>(`${path}/logs`, {
        unwrap: "logs",
        params: { page, per_page: PER_PAGE },
        silent: true,
        signal,
      }),
    placeholderData: keepPreviousData,
  });

  const entries = (query.data?.items ?? []).map(toEntry);

  return (
    <Card className="p-6">
      <h2 className="mb-4 flex items-center gap-2 border-b border-border/70 pb-3 text-base font-semibold text-foreground">
        <History className="size-4 text-primary" aria-hidden />
        {title}
      </h2>

      {query.isPending ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : query.isError ? (
        // Quiet: the rest of the page is still useful without the timeline.
        <p className="text-sm text-muted-foreground">The activity could not be loaded.</p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
      ) : (
        <ol className={query.isFetching ? "space-y-3 opacity-60" : "space-y-3"}>
          {entries.map((entry) => (
            <li
              key={entry.key}
              className="flex flex-col gap-1 border-b border-border/60 pb-3 last:border-b-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">{entry.what}</p>
                {entry.changes.map((change) => (
                  <p key={change.field} className="text-xs text-muted-foreground">
                    {change.field}: {change.from} → {change.to}
                  </p>
                ))}
                {entry.remarks ? (
                  <p className="whitespace-pre-wrap break-words text-xs text-muted-foreground">
                    {entry.remarks}
                  </p>
                ) : null}
              </div>
              <p className="shrink-0 text-xs text-muted-foreground sm:text-right">
                {entry.when ? formatDateTime(entry.when) : "—"}
                {entry.who ? <span className="block">{entry.who}</span> : null}
              </p>
            </li>
          ))}
        </ol>
      )}

      {query.data?.meta && (query.data.meta.pageCount ?? 1) > 1 ? (
        <Pagination
          meta={query.data.meta}
          onPageChange={setPage}
          disabled={query.isFetching}
          className="mt-3"
        />
      ) : null}
    </Card>
  );
}
