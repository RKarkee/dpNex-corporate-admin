/**
 * The permission names the Consignment Request report checks. Plain data,
 * no directive (see `consignments/admin/permissions.ts` for why).
 *
 * This report covers the same pending/approved/rejected request figures the
 * Consignment Request and Consignment Admin sections already gate on, so it
 * reuses their view grants rather than inventing a new "reports" permission
 * the backend has not published.
 */
/** QA FE-113. `view_reports_operations` ("Operations reports") confirmed in the role payload, 15 Dec. */
export const REQUEST_REPORT_PERMISSIONS: string[] = [
  "view_reports_operations",
];
