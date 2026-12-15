/**
 * `GET /corporate/pickuprequests` requires one of these (Postman: "Requires
 * view_pickup_request, view_any_pickup_request or manage_pickup_requests").
 */
export const PICKUP_VIEW_PERMISSIONS: string[] = [
  "view_pickup_request",
  "view_any_pickup_request",
  "manage_pickup_requests",
];

/** "Ask for a pickup" (role payload, 15 Dec). Gates "Request a pickup". */
export const PICKUP_CREATE_PERMISSION = "create_pickup_request";

/**
 * Postman: the requester (`cancel_pickup_request`) or staff
 * (`cancel_any_pickup_request` / `manage_pickup_requests`).
 */
export const PICKUP_CANCEL_PERMISSIONS: string[] = [
  "cancel_pickup_request",
  "cancel_any_pickup_request",
  "manage_pickup_requests",
];

/** The API refuses a cancel once the driver is on the way. */
export const PICKUP_CANCELLABLE_STATUSES = ["PENDING", "ASSIGNED"];
