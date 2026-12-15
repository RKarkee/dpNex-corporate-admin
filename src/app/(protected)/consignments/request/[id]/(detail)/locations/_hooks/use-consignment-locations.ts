"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { fetchLocation, listLocations } from "../services/locations.service";

/**
 * Query keys for one request's locations.
 *
 * Scoped by `requestId` so two requests open in two tabs never share a cache
 * entry, and invalidating one leaves the other alone.
 */
export const locationKeys = {
  all: (requestId: string) => ["consignment-locations", requestId] as const,
  list: (requestId: string, page: number, perPage: number) =>
    [...locationKeys.all(requestId), "list", { page, perPage }] as const,
  detail: (requestId: string, locationId: number) =>
    [...locationKeys.all(requestId), "detail", locationId] as const,
};

/**
 * One page of locations.
 *
 * `keepPreviousData` keeps the table populated while the next page loads,
 * rather than collapsing to a skeleton and back on every page change.
 */
export function useConsignmentLocations(
  requestId: string,
  page: number,
  perPage = 10,
) {
  return useQuery({
    queryKey: locationKeys.list(requestId, page, perPage),
    queryFn: ({ signal }) => listLocations({ requestId, page, perPage, signal }),
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchOnMount: "always",
  });
}

/**
 * One location, read fresh when a dialog opens.
 *
 * `enabled` makes this safe to call unconditionally from a dialog that may have
 * nothing selected. The list row seeds `placeholderData` so the dialog paints
 * immediately with what is known.
 */
export function useConsignmentLocation(
  requestId: string,
  locationId: number | undefined,
  placeholder?: unknown,
) {
  return useQuery({
    queryKey: locationKeys.detail(requestId, locationId ?? -1),
    queryFn: ({ signal }) =>
      fetchLocation(requestId, locationId as number, signal),
    enabled: typeof locationId === "number",
    placeholderData: placeholder as never,
    staleTime: 0,
    refetchOnMount: "always",
  });
}
