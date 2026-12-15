/**
 * Pickup list filters ↔ URL ↔ API query.
 *
 * Parameters from the live API docs (`GET /corporate/pickuprequests`,
 * PickupRequestIndexFilterRequest), 15 Dec. By default the API lists open runs
 * only: COMPLETED and CANCELLED are left out unless `status` names them or
 * `include_closed=1` (QA PICK-006).
 *
 * Not offered: `pickup_no` (the search `q` already matches the pickup number),
 * `customer_id` / `corporate_id` (always your own company), `assigned_to`
 * (applied for queue managers only), `user_id` (would need a colleague picker).
 */

import type { QueryParams } from "@/shared/api/http/types";

export const PICKUP_STATUSES = [
  "PENDING",
  "ASSIGNED",
  "ON_THE_WAY",
  "PICKED_UP",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
] as const;

export const PICKUP_PER_PAGE_OPTIONS = [15, 25, 50, 100] as const;
export const PICKUP_DEFAULT_PER_PAGE = 15;

export interface PickupFilterValues {
  /** Pickup number or remarks, max 60. */
  q: string;
  /** Runs holding this shipment (prefix), max 60. */
  tracking_no: string;
  status: string[];
  /** "true" → also COMPLETED and CANCELLED when no status is chosen. */
  include_closed: string;
  vehicle_type: string;
  /** "true" | "false" | "" */
  has_driver: string;
  pickup_date_from: string;
  pickup_date_to: string;
  created_from: string;
  created_to: string;
  weight_min: string;
  weight_max: string;
  boxes_min: string;
  boxes_max: string;
}

export const EMPTY_PICKUP_FILTERS: PickupFilterValues = {
  q: "",
  tracking_no: "",
  status: [],
  include_closed: "",
  vehicle_type: "",
  has_driver: "",
  pickup_date_from: "",
  pickup_date_to: "",
  created_from: "",
  created_to: "",
  weight_min: "",
  weight_max: "",
  boxes_min: "",
  boxes_max: "",
};

/** In the More filters panel (opened on load when any is set). */
export const ADVANCED_KEYS = [
  "vehicle_type",
  "has_driver",
  "pickup_date_from",
  "pickup_date_to",
  "created_from",
  "created_to",
  "weight_min",
  "weight_max",
  "boxes_min",
  "boxes_max",
] as const satisfies readonly (keyof PickupFilterValues)[];

const SCALAR_KEYS = [
  "q",
  "tracking_no",
  "include_closed",
  ...ADVANCED_KEYS,
] as const satisfies readonly (keyof PickupFilterValues)[];

export interface PickupListState {
  filters: PickupFilterValues;
  page: number;
  perPage: number;
}

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
const isNumber = (v: string) => v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0;
const isInt = (v: string) => /^\d+$/.test(v);

function read(key: (typeof SCALAR_KEYS)[number], raw: string): string {
  const v = raw.trim();
  switch (key) {
    case "q":
    case "tracking_no":
      return v.slice(0, 60);
    case "include_closed":
      return v === "true" || v === "1" ? "true" : "";
    case "has_driver":
      return v === "true" || v === "false" ? v : "";
    case "vehicle_type":
      return /^[A-Z_]{2,30}$/.test(v) ? v : "";
    case "weight_min":
    case "weight_max":
      return isNumber(v) ? v : "";
    case "boxes_min":
    case "boxes_max":
      return isInt(v) ? v : "";
    default:
      return isDate(v) ? v : "";
  }
}

export function parsePickupListState(
  searchParams: { get(key: string): string | null; getAll(key: string): string[] } | null,
): PickupListState {
  const filters: PickupFilterValues = { ...EMPTY_PICKUP_FILTERS };
  for (const key of SCALAR_KEYS) filters[key] = read(key, searchParams?.get(key) ?? "");
  filters.status = (searchParams?.getAll("status") ?? []).filter((s) =>
    (PICKUP_STATUSES as readonly string[]).includes(s),
  );

  const page = Number(searchParams?.get("page") ?? "1");
  const perPage = Number(searchParams?.get("per_page") ?? "");
  return {
    filters,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    perPage: (PICKUP_PER_PAGE_OPTIONS as readonly number[]).includes(perPage)
      ? perPage
      : PICKUP_DEFAULT_PER_PAGE,
  };
}

export function buildPickupListQuery({ filters, page, perPage }: PickupListState): string {
  const params = new URLSearchParams();
  for (const key of SCALAR_KEYS) if (filters[key]) params.set(key, filters[key]);
  for (const status of filters.status) params.append("status", status);
  if (page > 1) params.set("page", String(page));
  if (perPage !== PICKUP_DEFAULT_PER_PAGE) params.set("per_page", String(perPage));
  return params.toString();
}

/** Filter values → API query (page / per_page added by the service). */
export function toPickupApiFilters(filters: PickupFilterValues): QueryParams {
  const out: QueryParams = {};
  for (const key of SCALAR_KEYS) {
    if (!filters[key]) continue;
    // Booleans as 1/0, the form Laravel's `boolean` rule accepts.
    out[key] =
      key === "include_closed" || key === "has_driver"
        ? filters[key] === "true"
          ? 1
          : 0
        : filters[key];
  }
  // `include_closed` only matters when no status is chosen.
  if (filters.status.length > 0) {
    out.status = filters.status;
    delete out.include_closed;
  }
  return out;
}

export function countPickupFilters(filters: PickupFilterValues): number {
  return SCALAR_KEYS.filter((key) => filters[key] !== "").length + (filters.status.length ? 1 : 0);
}

export function countAdvancedPickupFilters(filters: PickupFilterValues): number {
  return ADVANCED_KEYS.filter((key) => filters[key] !== "").length;
}
