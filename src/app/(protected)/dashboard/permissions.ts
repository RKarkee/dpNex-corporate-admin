/**
 * The dashboard reads `GET /corporate/reports/dashboard`, which answers 403
 * without `view_reports_summary` (QA FE-113). Users without it land on the
 * first menu page they can open instead (`homePathFor`).
 */
export const DASHBOARD_PERMISSIONS: string[] = ["view_reports_summary"];
