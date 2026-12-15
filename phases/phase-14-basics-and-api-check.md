# Phase 14 — Get the basics green, check every API call

**Status:** code complete — awaiting your verification.

The first phase of the plan made after QA's frontend audit (`frontend-audit/`, backend of 24 Nov 2026). It changes no behaviour: it makes the lint check pass again, brings the docs up to date, and checks every endpoint the portal calls against the Postman collections.

## Working rule from this phase on

**Before building, check each endpoint a phase uses against the Postman collection:** method, path, request fields, response fields and permission. If an endpoint is not documented, ask the backend team first. Do not build on a guess.

Collections checked (all dated after the 6 Oct 2026 baseline):

| File | What it holds |
|---|---|
| `Dpnex.postman_collection_06oct2026.json` | Every route as of 6 Oct (1,137 requests, 172 corporate) |
| `dpnex-new-apis-since-06oct2026` | 34 routes added since 6 Oct |
| `dpnex-changed-apis-since-06oct2026` | Routes whose fields changed |
| `dpnex-harmless-changed-apis-since-06oct2026` | Routes that only gained `is_system_default`, `email_verified_at` or `opening_balance` |

## 1. Lint errors fixed (16 → 0)

| File | Error | Fix |
|---|---|---|
| `consignments/{admin,request}/_hooks/use-*.ts` (4), both list services, both `*-filter-params.ts` | `any` in filter maps | Typed as `QueryParams`, the client's own query type |
| `consignment-filters/use-consignment-meta.ts` | `any` | Returns `MetaPayload["controls"]` |
| `consignment-filters/filter-comboboxes.tsx` | `any` | Fetcher returns `Promise<AsyncComboboxPage>` |
| `consignment-filters/filter-atoms.tsx` | `setState` inside an effect | Follows the prop during render instead (React's recommended pattern); same behaviour |
| `bulk-upload/batch-rows-table.tsx` | Wrote to a ref passed in as a prop | Uses the caller's ref object as the scroll box directly; `scrollRef` is now `RefObject` (the only caller already passes one) |

17 warnings remain (13 × `<img>`, 4 × React Compiler notes on `react-hook-form`'s `watch`). Warnings do not fail the check.

## 2. API check: what the portal calls that no collection documents

Each item below is called by code that ships today. None is in any of the four collections.

### Visible in the UI — needs an answer before users rely on it

| Call | Where | Notes |
|---|---|---|
| `GET /corporate/consignments/{id}/billings/summary` | Consignment Admin → Billing tab | QA saw 404 (FE-146). Use `GET /corporate/billing/summary`. Phase 15 |
| `GET /corporate/consignments/{id}/billings/statement` | Same tab, "Bill statement" | QA saw 404 (FE-146). Use `GET /corporate/billing/statement`. Phase 15 |

### Confirmed working, but not in the collections

Confirmed working on 15 Dec, so these are not blocked. Ask the backend team to add them to the collection so the next check finds them:

- **Consignment Admin writes.** Corporate users may create and edit consignments; their role's permissions decide who sees each action (decision of 15 Dec). QA's CONS-010 is answered by this. The calls: `POST /corporate/consignments`, `PUT /corporate/consignments/{id}`, `POST/PATCH/DELETE …/boxes` and `…/items`, `POST …/{id}/updatestatus`, `POST …/{id}/restore`. The collection documents only `GET` for these.

- `POST /corporate/users/{id}/reset-password` (Users → Reset password)
- `POST /auth/password/forgot`, `/resend`, `/verify`, `/reset` (Forgot password page). The 6 Oct collection documents `POST /forgot-password` and `POST /reset-password` instead; the paths in the code are the ones that work.

### Still to confirm

| Call | Where | Notes |
|---|---|---|
| `POST /password/change`, `/password/change/otp`, `/otp/resend` | Change password page | Not documented |
| `GET /password-policy` | Password rules checklist | Not documented |
| `POST /email/verify/otp` | Email verification page | Collection has `GET /email/verify/{id}/{hash}` (link) and `POST /email/verification-notification` only |

These came in the two most recent commits (`7933850`, `f0fe56b`) and are probably newer than the collections.

### Not visible — dead code

`POST …/events`, `…/assign`, `…/reassign` on both consignment requests and consignments. Their buttons are commented out in both `detail-actions.tsx` files, so users cannot reach them. None of the six is documented for `/corporate`. Removed when the duplicate consignment code is merged (Phase 21), or earlier if they get in the way.

### Documented and used correctly

Everything else: auth (`/login`, `/me`, `/logout`), `/meta`, all 19 `get-lists`, labels, consignment requests and their boxes, items, documents, charges, locations (read), bulk upload, cancel, update status, sender and receiver; consignment reads, documents, labels; bills and their particulars, payments, adjustments, PDF; billing summary, statement, credit, accounts; reports; users, roles, permissions; profile, KYC (including `DELETE`, which the changed-API collection lists as working since 6 Oct); notifications, preferences, devices, attention summary; pickups; approval requests; support tickets; check rates, track, remote address, weight and dimension, restricted items.

### Permission check of those actions (for Phase 17)

| Action | Gated by permission today? |
|---|---|
| Create (`/consignments/admin/create`, `/new`) | Yes, page needs `create_consignment` or `add_consignment`. The "New consignment" button on the list is commented out |
| Edit | Yes, `update_consignment`, `edit_consignment` or `approve_consignment` |
| Delete | Yes, `delete_consignment` or `destroy_consignment` |
| Update status | Yes, status permissions plus the API's `next_statuses` |
| Charges | Yes, `add_consignment_charges` / `update_consignment_charges` plus the API's `can_update_charges` |
| Boxes add / edit / delete | Not offered: the buttons are commented out |
| **Cancel** (detail page) | **No.** Shown to everyone who can open the consignment; its check is commented out |
| **Restore** (Deleted tab) | **No.** Shown to everyone who can open the list |

The collections name no permission for cancel or restore, so the backend team needs to say which ones to check.

## 3. Rules QA relies on that no collection documents

QA's guides say the 24 Nov backend has these. They are not in any of the four collections, so Phases 16 and 18 wait for the newer collection (the one QA refers to, with examples named "(2026-11-24)"):

- `confirm_duplicate` on booking (FE-101)
- `last_review` on a request (FE-107)
- `POST /corporate/supporttickets/{id}/reopen` (FE-118)
- `include_closed`, `status[]`, `q` and date filters on `/corporate/pickuprequests` (PICK-006)
- `shipment_stage`, `pickup_stage`, `consignment_tracking_no` on requests (CONS-011)

`POST /corporate/consignmentrequests/{id}/resubmit` **is** in the 6 Oct collection.

## 4. Docs updated

- `README.md` — removed the mock login and the old folder tree; describes how the app really signs in and talks to the API today.
- `phases/README.md` — phases 2–5 marked as built (the code exists), 6 still open; Phases 14–22 added; API contract corrected (the browser calls the API directly, `NEXT_PUBLIC_API_BASE_URL`, no gateway route).

## Verify

1. `npm run lint && npm run typecheck && npm run build` — all three pass.
2. Consignment Request and Consignment Admin lists: type in the search box, clear a filter, use the back button. The search box follows each change (the `filter-atoms.tsx` fix).
3. Consignment Request → Bulk upload → open a batch's rows: scroll to the bottom; more rows load, and the first column stays pinned when scrolling sideways (the `batch-rows-table.tsx` fix).

## Questions for the backend team

1. Can we have the 24 Nov Postman collection?
2. Which of the calls still to confirm in section 2 exist, and with what fields? Please add the confirmed password routes to the collection.
3. Which permissions control cancelling and restoring a consignment (and a consignment request)?
