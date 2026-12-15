/**
 * The permission names the Consignment Admin module checks. Plain data, no
 * directive.
 *
 * **This file must not be `"use client"`.** It is imported by the Server
 * Component pages *and* by the client hook. When a Server Component imports
 * from a `"use client"` module, Next replaces every export with a
 * client-reference proxy — a component still renders, but a plain array comes
 * back as an opaque object and spreading it throws at runtime. Constants shared
 * across the boundary belong in a module with no directive at all.
 *
 * Names confirmed on 15 Dec against the role payload. Where there is an
 * "own" and an "any" variant both are listed; `canAny` means one is enough,
 * and the API applies ownership.
 *
 * Deliberately separate from the Consignment Request module's list: these are
 * different resources, and the day they need different grants this file is
 * where that happens.
 */
export const CONSIGNMENT_ADMIN_PERMISSIONS: {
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
} = {
  // Names confirmed against the role payload (GET /corporate/me roles, 15 Dec).
  // "own" + "any" variants: either is enough; the API applies ownership.
  view: ["view_consignment", "view_any_consignment"],
  create: ["create_consignment"],
  update: ["edit_consignment", "edit_any_consignment"],
  delete: ["delete_consignment", "delete_any_consignment"],
  // No status permission exists: edit_any_consignment "change status where
  // the status rules allow it"; the record's own flag still applies.
  updateStatus: ["edit_consignment", "edit_any_consignment"],
  // edit_consignment covers "boxes, items, charges and documents".
  addCharges: ["edit_consignment", "edit_any_consignment"],
  updateCharges: ["edit_consignment", "edit_any_consignment"],
  viewCharges: ["view_consignment_charges"],
  cancel: ["cancel_consignment", "cancel_consignment_any"],
  restore: ["restore_consignment", "restore_any_consignment"],
  addBoxes: ["add_boxes"],
  updateBoxes: ["update_boxes"],
  deleteBoxes: ["delete_boxes"],
  addItems: ["add_items"],
  updateItems: ["update_items"],
  deleteItems: ["delete_items"],
  generateLabel: ["generate_local_label"],
  printLabel: ["print_label"],
};
