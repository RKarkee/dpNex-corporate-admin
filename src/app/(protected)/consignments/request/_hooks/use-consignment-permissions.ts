"use client";

import { canAny } from "@/shared/auth/permissions";
import { useOptionalSession } from "@/shared/auth/session-context";

import { CONSIGNMENT_PERMISSIONS } from "../permissions";

/**
 * What the signed-in user may do with consignment requests.
 *
 * The names themselves live in `../permissions.ts`, which carries no
 * `"use client"` directive — the Server Component pages import them for their
 * `RequirePermission` guards, and re-exporting them from here would hand those
 * pages a client-reference proxy instead of an array. See that file for why the
 * lists accept aliases.
 */

export interface ConsignmentPermissions {
  canView: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  /** The user's side only — pair with the record's own `can_*` flag. */
  canUpdateStatus: boolean;
  canAddCharges: boolean;
  canUpdateCharges: boolean;
  canViewCharges: boolean;
  canCancel: boolean;
  canRestore: boolean;
  canAddBoxes: boolean;
  canUpdateBoxes: boolean;
  canDeleteBoxes: boolean;
  canAddItems: boolean;
  canUpdateItems: boolean;
  canDeleteItems: boolean;
  canGenerateLabel: boolean;
  canPrintLabel: boolean;
  /** Creating requests from a spreadsheet — the Bulk Upload tab. */
  canBulkUpload: boolean;
}

export function useConsignmentPermissions(): ConsignmentPermissions {
  const user = useOptionalSession();

  return {
    canView: canAny(user, CONSIGNMENT_PERMISSIONS.view),
    canCreate: canAny(user, CONSIGNMENT_PERMISSIONS.create),
    canUpdate: canAny(user, CONSIGNMENT_PERMISSIONS.update),
    canDelete: canAny(user, CONSIGNMENT_PERMISSIONS.delete),
    canUpdateStatus: canAny(user, CONSIGNMENT_PERMISSIONS.updateStatus),
    canAddCharges: canAny(user, CONSIGNMENT_PERMISSIONS.addCharges),
    canUpdateCharges: canAny(user, CONSIGNMENT_PERMISSIONS.updateCharges),
    canViewCharges: canAny(user, CONSIGNMENT_PERMISSIONS.viewCharges),
    canCancel: canAny(user, CONSIGNMENT_PERMISSIONS.cancel),
    canRestore: canAny(user, CONSIGNMENT_PERMISSIONS.restore),
    canAddBoxes: canAny(user, CONSIGNMENT_PERMISSIONS.addBoxes),
    canUpdateBoxes: canAny(user, CONSIGNMENT_PERMISSIONS.updateBoxes),
    canDeleteBoxes: canAny(user, CONSIGNMENT_PERMISSIONS.deleteBoxes),
    canAddItems: canAny(user, CONSIGNMENT_PERMISSIONS.addItems),
    canUpdateItems: canAny(user, CONSIGNMENT_PERMISSIONS.updateItems),
    canDeleteItems: canAny(user, CONSIGNMENT_PERMISSIONS.deleteItems),
    canGenerateLabel: canAny(user, CONSIGNMENT_PERMISSIONS.generateLabel),
    canPrintLabel: canAny(user, CONSIGNMENT_PERMISSIONS.printLabel),
    canBulkUpload: canAny(user, CONSIGNMENT_PERMISSIONS.bulkUpload),
  };
}
