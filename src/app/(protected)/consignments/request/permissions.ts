/**
 * The permission names this feature checks. Plain data, no directive.
 *
 * **This file must not be `"use client"`.** It is imported by the Server
 * Component pages (`page.tsx`, `create/page.tsx`, …) *and* by the client hook.
 * When a Server Component imports from a `"use client"` module, Next replaces
 * every export with a client-reference proxy — a component still renders, but a
 * plain array comes back as an opaque object, and spreading it throws
 * "CONSIGNMENT_PERMISSIONS.view is not iterable" at runtime. Constants shared
 * across the boundary belong in a module with no directive at all.
 *
 * Names confirmed on 15 Dec against the role payload (`/me` roles with
 * labels and `in_use`). Where the backend has an "own" and an "any" variant,
 * both are listed: either is enough, and the API applies ownership.
 */
export const CONSIGNMENT_PERMISSIONS: {
  view: string[];
  create: string[];
  update: string[];
  delete: string[];
  updateStatus: string[];
  addCharges: string[];
  updateCharges: string[];
  /** See the Charges tab at all. */
  viewCharges: string[];
  cancel: string[];
  restore: string[];
  addBoxes: string[];
  updateBoxes: string[];
  deleteBoxes: string[];
  addItems: string[];
  updateItems: string[];
  deleteItems: string[];
  generateLabel: string[];
  printLabel: string[];
  bulkUpload: string[];
} = {
  // Names confirmed against the role payload (GET /corporate/me roles, 15 Dec).
  // "own" + "any" variants: either is enough; the API applies ownership.
  view: ["view_consignment", "view_any_consignment"],
  create: ["create_consignment"],
  update: ["edit_consignment", "edit_any_consignment"],
  delete: ["delete_consignment", "delete_any_consignment"],
  // No status permission exists: edit_any_consignment "change status where
  // the status rules allow it"; the record's own flag still applies.
  // Plus the company decisions, which are status moves too: a company
  // approver may hold only those (statuses are then filtered per decision).
  updateStatus: [
    "edit_consignment",
    "edit_any_consignment",
    "corporate_approve_consignment_request",
    "corporate_reject_consignment_request",
    "corporate_request_consignment_modification",
  ],
  // edit_consignment covers "boxes, items, charges and documents".
  addCharges: ["edit_consignment", "edit_any_consignment"],
  updateCharges: ["edit_consignment", "edit_any_consignment"],
  viewCharges: ["view_consignment_charges"],
  cancel: ["cancel_consignment_request", "cancel_consignment_request_any"],
  restore: ["restore_consignment", "restore_any_consignment"],
  addBoxes: ["add_boxes"],
  updateBoxes: ["update_boxes"],
  deleteBoxes: ["delete_boxes"],
  addItems: ["add_items"],
  updateItems: ["update_items"],
  deleteItems: ["delete_items"],
  generateLabel: ["generate_local_label"],
  printLabel: ["print_label"],
  // Creating requests from a spreadsheet — the Bulk Upload tab. Confirmed name,
  // the same grant the staff console checks.
  bulkUpload: ["bulk_upload_consignment_requests"],
};

/** Opening the list needs either — reading it, or being able to add to it. */
export const CONSIGNMENT_LIST_PERMISSIONS: string[] = [
  ...CONSIGNMENT_PERMISSIONS.view,
  ...CONSIGNMENT_PERMISSIONS.create,
];

/**
 * The company's own decisions on a request and the permission each needs
 * (role payload labels, 15 Dec: "set a request to approved / rejected by
 * corporate / modification required").
 */
export const COMPANY_DECISION_PERMISSIONS: Record<string, string> = {
  APPROVED_BY_CORPORATE: "corporate_approve_consignment_request",
  REJECTED_BY_CORPORATE: "corporate_reject_consignment_request",
  MODIFICATION_REQUIRED_BY_CORPORATE: "corporate_request_consignment_modification",
};
