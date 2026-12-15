# Phase 17 — Permissions and menus

**Status:** code complete — awaiting your verification. `tsc` and `eslint` pass (0 errors); `npm run build` has to run on the Mac.

QA FE-113: a corporate user without report rights (QA's "Corporate Operations" role) landed on an error dashboard and saw 8 menu links that answer 403. Every link and page is now gated by the permission its API checks, and users start on a page they can open.

## API / permission check (done first)

| Permission | Where it comes from | Used for |
|---|---|---|
| `view_pickup_request`, `view_any_pickup_request`, `manage_pickup_requests` | **Postman**: `GET /corporate/pickuprequests` "Requires view_pickup_request, view_any_pickup_request or manage_pickup_requests" | Pickup Requests menu, list and detail pages, Quick Action |
| `view_reports_summary` | Permission name in the Postman samples; QA FE-113 says which pages need it | Dashboard, Summary report, Customer report, Summary Quick Action |
| `view_reports_financial` | Permission name in the Postman samples; QA FE-113 | Billing report, Outstanding report |
| `view_reports_operations` | **QA's guide only — not in any Postman collection** | Consignment report, Requests report |
| Cancel / restore a consignment | **Not named anywhere** | Not gated — see Open questions |

## What changed

### Menu (`shared/config/nav-constant.ts`)

| Item | Before | Now |
|---|---|---|
| Dashboard | everyone | `view_reports_summary` |
| Pickup Requests | everyone | any of the three pickup permissions |
| Reports → Consignment | consignment view permissions | `view_reports_operations` |
| Reports → Customer | everyone | `view_reports_summary` |
| Reports → Requests | consignment view permissions | `view_reports_operations` |
| Reports → Billing | everyone | `view_reports_financial` |
| Reports → Outstanding | everyone | `view_reports_financial` |
| Reports → Summary | consignment view permissions | `view_reports_summary` |

The Reports group disappears when none of its reports is allowed.

### Pages
`RequirePermission` with the same lists on: Dashboard, Pickup Requests list and detail (the detail now checks before it fetches), and all six reports (Customer, Billing and Outstanding had no guard before). Each page's list lives in its own `permissions.ts`: new `dashboard/permissions.ts` and `pickup-requests/permissions.ts`; the six `reports/*/permissions.ts` updated.

### Start page (`shared/config/navigation.ts` → `homePathFor`)
The first menu page the user may open, in menu order; Profile if none. A user without dashboard rights who signs in, or opens `/`, `/dashboard` or any page they may not open, is sent there instead of an error (the guard used to send everyone to `/dashboard`, which would now loop). For "Corporate Operations" that is Check Rate / Track or Consignments → Requests, depending on the role.

### Quick Actions
Request a pickup is now gated by the pickup permissions too.

## Verify

1. `npm run lint && npm run typecheck && npm run build`.
2. Sign in as a user **with** all report permissions: menu and dashboard as before.
3. Sign in as QA's **Corporate Operations** user (or any role without `view_reports_summary`): lands on a working page, not the dashboard; every visible link opens; Dashboard, Summary and Customer reports are not in the menu.
4. Type `/dashboard` or `/reports/billing` in the address bar without the permission: you are sent to your start page.
5. Without a pickup permission: no Pickup Requests in the menu, no "Request a pickup" Quick Action.

## Open questions (backend)

1. Is `view_reports_operations` the real name for the Consignment and Requests reports? It comes from QA's guide only. If it is wrong, those two reports disappear from the menu for everyone: change `reports/consignments/permissions.ts`, `reports/requests/permissions.ts` and the two lines in `nav-constant.ts`.
2. Which permissions control cancelling and restoring a consignment (and a consignment request)? The Cancel button (shipment detail) and Restore (Deleted Shipments tab) are still shown to everyone who can open the shipment.

## Added 15 Dec: list filters checked against the API

Checked each list's filters against the query parameters in the Postman collections. The live docs (`https://api.dpnex.com/docs`, 3.7 MB) could not be read in full; the machine-readable spec (`/docs.postman`, `/docs.openapi`) would allow a complete check.

### Built

| Screen | Change | API parameter |
|---|---|---|
| Requests, Shipments | **Status chips in one row** (QA FE-127): as many as fit; the rest in a **More** popup where a click selects or unselects at once; a chosen status always shows in the row. New `shared/components/consignment-filters/status-chip-row.tsx` | `status[]` |
| Users | Search runs **on the server** (name or email, every page) instead of the current page only; status filter (All / Active / Disabled); user type filter (labels from `/meta` → `user_type`); rows per page (15/25/50/100). All four parameters the live docs list | `search`, `status`, `user_type`, `per_page` |
| Roles | Search box now sends `name`; it sent `search`, which the API does not have, so it did nothing | `name` |
| Bulk uploads | "Uploaded by: Only me" in More filters | `mine=true` |
| **Pickups** (QA PICK-006) | New filter bar, from the live docs you pasted: search (pickup no. or remarks), shipment tracking no., **Show completed and cancelled**, status chips (same one-row + More as Requests); More filters: vehicle, driver assigned, pickup dates, created dates, weight and box ranges, rows per page. Filters live in the URL. The empty state offers "Show completed and cancelled", since the API hides closed runs by default | `q`, `tracking_no`, `include_closed`, `status[]`, `vehicle_type`, `has_driver`, `pickup_date_from/to`, `created_from/to`, `weight_min/max`, `boxes_min/max`, `per_page` |
| Support tickets | Rows per page (15/25/50/100), kept in the URL. Every other documented filter was already built | `per_page` |
| Invoices | Type filter: All / Bills / Opening balance. The search box now says "Search this page…": the list API has no search parameter | `invoice_type` |

### Already built (no change)
Requests (29 filters), Shipments (38), Reports (all but the new `batch_mode`), Notifications, Billing accounts (incl. Default).

### Not built, on purpose
- **Approvals `source`** — the API says "admin review queue only".
- **Tickets `raised_by_staff`** — needs a staff id from `/staff/get-lists`, an internal list.
- **Uploads `requested_by`** — needs a user picker; "Only me" covers the common case.
- **Pickups** `pickup_no` (search covers it), `customer_id`/`corporate_id` (own company), `assigned_to` (queue managers only), `user_id` (needs a colleague picker).
- **Tickets** `cif_id` (always your own company).
- **Reports `batch_mode`** — Phase 22.

### Verify
1. Requests and Shipments at laptop and phone width: one row of status chips; More opens a list; clicking an item selects it at once and it appears in the row; clicking it in the row removes it.
2. Users: search a name that is on page 2; it is found. Status filter works.
3. Roles: search a role name; the list narrows.
4. Invoices: type filter narrows the list.
5. Bulk uploads → More filters → Only me.
6. Pickups: a completed pickup appears after ticking Show completed and cancelled; status chips, vehicle and dates narrow the list; reload keeps the filters.
7. Tickets: rows per page changes the page size and survives a reload.


## Update 15 Dec — names confirmed from the role payload

The user's `/me` roles (with labels and `in_use`) settled the names. Changes:

| Action | Was checking | Now |
| --- | --- | --- |
| Edit, change status, add/change charges | `update_consignment`, `update_consignment_status`, `update_tracking_status`, `add_consignment_charges`, `update_consignment_charges` (none exist) | `edit_consignment` / `edit_any_consignment` |
| Delete | `destroy_consignment` (does not exist) | `delete_consignment` / `delete_any_consignment` |
| Create | + `add_consignment` (does not exist) | `create_consignment` |
| Shipments menu + list | `approve_consignment` | `view_consignment` / `view_any_consignment` |
| Cancel (was not gated) | — | requests: `cancel_consignment_request(_any)`; shipments: `cancel_consignment(_any)` |
| Restore deleted (was not gated) | — | `restore_consignment` / `restore_any_consignment` |
| Boxes and items (were all on "edit") | edit | `add_boxes`, `update_boxes`, `delete_boxes`, `add_items`, `update_items`, `delete_items` |
| Charges tab | always shown | `view_consignment_charges` |
| Shipment Billing tab | always shown | `view_billing` |
| Labels | always shown | generate: `generate_local_label`; download: `print_label` |
| Billing summary | `view_billing_summary` ("not used yet") | `view_billing` |

`view_reports_operations` is confirmed (Operations reports).

Still open:
- **`corporate_reset_user_password` is not in the list** (check commented out 15 Dec; button shows for everyone except on your own row), so the Reset
  password button on Users shows for nobody (even a Corporate Admin with every
  permission). Backend: which permission allows a user reset?
- `track_consignment` is labelled "Staff: carrier tracking", but corporate
  admins hold it and Check Rate / Track uses it. Fine as is; confirm.
- `export_reports`: done — gates the Billing report's Download button (the
  only server export; other reports have no download).
- Done 15 Dec (second pass):
  - **Company decisions on requests**: Update status now offers
    APPROVED_BY_CORPORATE only with `corporate_approve_consignment_request`,
    REJECTED_BY_CORPORATE only with `corporate_reject_consignment_request`,
    MODIFICATION_REQUIRED_BY_CORPORATE only with
    `corporate_request_consignment_modification`; every other status needs
    `edit_consignment(_any)`. A company approver with only those grants now
    sees Update status, limited to their decisions.
  - **Pickups**: "Request a pickup" needs `create_pickup_request`. New
    "Cancel pickup" on the pickup page (POST `…/pickuprequests/{id}/cancel`,
    reason required, ≤ 500) with `cancel_pickup_request` /
    `manage_pickup_requests`, only while PENDING or ASSIGNED.
  - **Users**: the Roles section of the user form needs `assign_role`;
    without it no roles are sent.
  - `restore_role`: nothing to gate — the portal has no deleted-roles screen.
