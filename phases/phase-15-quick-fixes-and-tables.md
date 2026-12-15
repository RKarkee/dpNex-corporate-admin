# Phase 15 — Quick fixes and tables

**Status:** code complete — awaiting your verification. `tsc` and `eslint` pass (0 errors); `npm run build` has to run on the Mac.

Fixes from QA's audit (`frontend-audit/fe-guide-2-corporate.md`) that are wrong today and low risk, plus pinned table columns on phones.

## API check (done first)

Every endpoint used here is in the 6 Oct collection:

| Endpoint | Used for | Collection |
|---|---|---|
| `POST /corporate/supporttickets/{id}/replies` | Ticket reply | `message` required; `is_internal` optional and ignored for corporate callers (QA) |
| `GET /corporate/billing/statement` | Account statement page (linked from the consignment Billing tab) | `from`, `to`, `display_currency`; `format=pdf` added since 6 Oct |
| `POST /corporate/consignmentrequests/{id}/updatestatus` (and the consignment one, confirmed working 15 Dec) | Update status | `status` and `have_new_location` required |
| `GET /corporate/consignmentrequests/{id}/locations` | Locations tab (read only) | GET documented |

## What changed

### FE-104 — No "Internal note" in tickets
`support-tickets/[id]/_components/ticket-thread.tsx`, `services/support-ticket.service.ts`, `_hooks/use-reply-to-ticket.ts`, `lib/ticket-replies.ts`

One box, "Reply to DPNEX support", button "Send reply". The payload is `{ message }` only. Removed: the Reply to customer / Internal note switch, the amber note styling, the "Sent to customer" badges, and the "N visible to the customer" count.

### FE-105 — Location entry removed for corporate users
The API refuses every location write from a corporate user (403, tested by QA 23–24 Nov).

- **Consignment Request → Locations tab:** Add Location, Edit and Delete removed. The table and View stay. `locations-tab.tsx`; the write hooks and service functions removed; `location-form-dialog.tsx` and `location-validation.ts` deleted.
- **Update status dialog** (request and consignment): "Record a new location" and its place fields removed. The dialog sends `have_new_location: "N"` (required by the API), the status, comments, and the forwarder fields for "Forwarded with".
- Consignment Admin → Locations tab was already read-only.

### FE-123 — Edit forms no longer scroll sideways at laptop width
`shared/components/ui/form-rows.tsx`: `relative` on the scrolling wrapper, the fix QA tested live.

### FE-146 — Consignment Billing tab: no more 404s
`consignments/admin/[id]/(detail)/billing/`

`…/billings/summary` and `…/billings/statement` do not exist. Removed the summary cards and the statement dialog, plus their hooks, helpers and service functions (6 files deleted). A statement is of the whole account, so the tab's button is now **Account statement**, a link to `/billing/invoices/statement` (`GET /corporate/billing/statement`), shown only with `view_statement`. The consignment's own bills list is unchanged.

### FE-124 — Header fits a 375 px phone
`_components/header.tsx`, `_components/protected-layout.tsx`, `shared/components/ui/scroll-tabs.tsx`

Logo smaller below 640 px (`h-7`), tighter gaps, `overflow-x-clip` on the header, `min-w-0` on the shell and `<main>` so wide content scrolls inside its own box. Role editor: the permission-group tabs scroll instead of widening the page.

### NAV-002 — Quick Actions work
`dashboard/_components/quick-actions.tsx`

| Button | Opens | Shown with |
|---|---|---|
| New shipment | `/consignments/request/create` | `create_consignment` or `add_consignment` |
| Check rate / Track | `/rate-track` | `view_rate` or `track_consignment` |
| Summary report | `/reports/summary` | same permissions as the Summary report menu |
| Request a pickup | `/pickup-requests` | everyone (no pickup permission is checked yet; Phase 17) |

### Tables — pinned columns on phones
The shared table already pins the identifying column (left) and Actions (right), and most lists already cap the pinned column and hide less important columns on small screens. Fixed:

- **Consignment Request and Consignment Admin lists:** Actions had 4 icon buttons. Below 640 px, View and Update status stay one tap; Edit and Delete move into a **More (⋯)** menu, so the pinned column stays narrow. From 640 px up nothing changes.
- **Users list:** the pinned column was the avatar, which does not tell you whose row it is. The **Name** column is now pinned; the avatar scrolls.

### Menu names: Consignments → Requests / Shipments (your request, 15 Dec)
- Menu: "Consignment Request" → **Requests**, "Consignment Admin" → **Shipments**, both under **Consignments**.
- Shipment pages: list title and tabs (Shipments / Deleted Shipments), detail "Shipment", New / Create / Edit shipment, empty states, delete and restore dialogs, toasts.
- Request list tabs: Requests / Deleted Requests. Request pages keep "Consignment request" in their own titles.
- Check Rate notice: "Consignments → Requests", link "Book a shipment".
- **URLs unchanged** (`/consignments/request`, `/consignments/admin`), so links and bookmarks keep working.

## Verify

1. `npm run lint && npm run typecheck && npm run build`.
2. **Ticket:** open a ticket, reply. No Internal note switch; the reply appears in the thread.
3. **Request → Locations tab:** no Add/Edit/Delete, View works. **Update status** on a request: no location checkbox; approving works.
4. **Request → Edit** at 1280 px wide: no sideways page scroll.
5. **Consignment → Billing tab:** no error in the browser console for `billings/summary` or `billings/statement`; Account statement opens the statement page.
6. **Phone width (375 px, browser dev tools):** dashboard, request list, a report, role editor: no sideways page scroll. Request list: the ⋯ menu holds Edit and Delete. Users list: scroll sideways, the name stays.
7. **Dashboard:** each Quick Action opens its page; a user without the permission does not see it.
8. **Menu:** Consignments shows Requests and Shipments; Shipments opens the list titled Shipments.

## Left for later

- FE-106 (reason required on reject / send back) — Phase 16, with the rest of the request workflow.
- Pickup permission on Quick Actions and the menu — Phase 17.
