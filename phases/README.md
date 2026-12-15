# Build phases

The Corporate Admin Portal is built in phases. Each has its own file here with scope, files touched, verification steps, and what it deliberately leaves out.

**Working agreement:** one phase at a time. A phase ends when its checks pass and you have verified it yourself. The next phase does not start until you say so.

**API rule (from Phase 14):** before building, check every endpoint the phase uses against the Postman collection: method, path, fields and permission. If it is not documented, ask the backend team first; never build on a guess.

| Phase | Scope | Status |
|---|---|---|
| [1](phase-1-auth-foundation.md) | Auth, session, permissions, HTTP layer | ✅ Code complete (incl. 1.5 corporate fixes) — awaiting your verification |
| [2](phase-2-shared-data-layer.md) | DataTable, Pagination, AsyncCombobox, forms, toasts | ✅ Built (the code exists; this table was not updated at the time) |
| [3](phase-3-consignment-requests.md) | Consignment Requests — the template module | ✅ Built (as above) |
| [4](phase-4-users-roles.md) | Corporate-scoped Users & Roles | ✅ Built (as above) |
| [5](phase-5-dashboard-tracking-reports.md) | Dashboard, Tracking, Reports | ✅ Built (as above) |
| [6](phase-6-production-hardening.md) | Mobile nav, code splitting, tests, CI | ⬜ Not started — tests and CI move into Phase 21 |
| [7](phase-7-approval-requests.md) | Approval Requests — credit limit, discount, info updates | ✅ Code complete — awaiting your verification |
| [8](phase-8-support-tickets.md) | Support Tickets — 20-filter queue, raise, close | ✅ Code complete — awaiting your verification |
| [9](phase-9-pickup-requests.md) | Pickup Requests — book a van for ready consignments | ✅ Code complete — awaiting your verification |
| [10](phase-10-notifications.md) | Notifications — bell, attention menu, inbox, channels & devices | ✅ Code complete — awaiting your verification |
| [11](phase-11-labels.md) | Consignment request labels — generate, regenerate, history, download | ✅ Code complete — awaiting your verification |
| [12](phase-12-billing-accounts.md) | Billing menu (Invoice / Billing Accounts) — billing account list, detail, default account | ✅ Code complete — awaiting your verification |
| [13](phase-13-rate-track.md) | Check Rate / Track — standalone quote and shipment tracking | ✅ Code complete — awaiting your verification |

### After QA's frontend audit (24 Nov 2026)

Plan made from QA's audit (`frontend-audit/fe-guide-2-corporate.md`) and the Postman collections of 6 Oct and after. Each phase file is written when the phase starts.

| Phase | Scope | Status |
|---|---|---|
| [14](phase-14-basics-and-api-check.md) | Lint back to green; docs; every API call checked against the collections | ✅ Code complete — awaiting your verification |
| [15](phase-15-quick-fixes-and-tables.md) | Quick fixes: FE-104 internal note, FE-105 location writes, FE-123 form rows, FE-146 billing calls, FE-124 header on phones, NAV-002 quick actions; tables: pinned ID + Actions on every table, narrow on phones | ✅ Code complete — awaiting your verification |
| [16](phase-16-requests.md) | Requests: duplicate check, date rules, errors on the page, sent back + Resubmit, reason required, history | 🟡 Mostly done — CONS-011 stages and `last_review` wait on the docs |
| [17](phase-17-permissions-and-menus.md) | Permissions and menus: FE-113 gate Dashboard, reports and pickups; landing page by permission. Cancel/Restore gating waits on the backend naming the permission | ✅ Code complete — awaiting your verification |
| [18](phase-18-billing.md) | Billing: FE-152 report a payment, FE-154 proforma, bill type, FE-139 charge names, currency on lines, statement PDF + advance/adjustment totals | 🟡 Mostly done — statement adjustments list and receipts wait on the docs |
| [19](phase-19-pickups-and-tickets.md) | Pickups and tickets: PICK-006 filters, driver name, activity timelines, FE-118 reopen | ✅ Done |
| [20](phase-20-forms-a11y-theme.md) | Forms, accessibility, theme: FE-140 skip link, FE-148 dates, FE-129/130 form errors, FE-132 combobox names, FE-133 contrast; FE-158 theme file | 🟡 Mostly done — FE-158 and the rest of FE-132 left |
| 21 | Tests and CI, then merge the duplicated Request/Admin consignment code | ⬜ Not started |
| 22 | Optional: carrier size check, `batch_mode`, My rates, company switcher, label cancel, support report, bulk status | ⬜ Optional |

## The gate

No test framework exists yet (Phase 21 adds one), so this is the only automated check:

```bash
npm run lint && npm run typecheck && npm run build
```

Every phase must leave all three green.

## Background

- **Reference project:** `../depNext-cms` — the live Super Admin Portal. `docs/SUPER_ADMIN_PORTAL_REFERENCE.md` there is the source for the API contract and the module patterns.
- **Conventions:** [CLAUDE.md](../CLAUDE.md) (architecture) and [INSTRUCTION.md](../INSTRUCTION.md) (binding rules).
- **Branch:** `corporate_login`.

## Verified API contract

First taken from `Dpnex.postman_collection_27jul2026` (496 requests) and confirmed against live responses. Rechecked in Phase 14 against `Dpnex.postman_collection_06oct2026` (1,137 requests) and the three "since 6 Oct" collections.

| | |
|---|---|
| Base | `https://api.dpnex.com/api/v1`, in `NEXT_PUBLIC_API_BASE_URL`. The browser calls the API directly with the bearer token; there is no gateway route |
| Login | `POST /login`, **multipart FormData** (`email`, `password`) — not JSON |
| Login response | `{ status, message, data: { token, user } }` — two levels |
| Current user | `GET /me` → `{ user: … }` — **top level**, not under `data`. The envelope varies per endpoint |
| Auth | `Authorization: Bearer <token>` |
| **Corporate scope** | **`X-Corporate-Code: <code>` is mandatory** on `/me` and on every `/corporate/*` endpoint (172 in the 6 Oct collection). A *code* (`CDEFGH`), not the numeric `corporate_id`. Found on `data.user.corporates` at login |
| Refresh | **None.** No refresh token. `POST /logout` exists and is called, but treat the token as valid upstream until it expires |
| Lists | Laravel `{ data: { <resource>: [] }, meta: { current_page, last_page, per_page, total, from, to, links } }` |
| Enums | `GET /meta` → `data.controls.<name>.values` as `{key,label}[]` |

### Namespace

This portal uses **`/corporate/*` exclusively**. `/admin/*` is the Super Admin portal's surface.

`/corporate/consignmentrequests` (+ `boxes`, `items`, `documents`, `locations`, `charges`) · `/corporate/consignments` · `/corporate/users` · `/corporate/roles` · `/corporate/permissions` · `/corporate/profile` · `/corporate/kycdocuments` · `/corporate/addresses`

> **`depNext-cms` is not a reference for corporate auth or endpoints.** It only ever calls `/admin/*` and never sends `X-Corporate-Code`. It remains a good reference for component patterns and form conventions — nothing more.

## Standing risks

Carried across every phase. Details in the phase files.

1. **Empty permissions** — if the account's `permissions` map is missing or empty, permission-filtered nav collapses to Dashboard and every guarded page redirects. Unsettled; the first real `/me` response decides it.
2. **Token lifetime is unknown** — no `exp`, no refresh. Cookie durations are our policy, not a fact.
3. **Logout does not revoke** — it clears our cookies; the token stays valid upstream until it expires.
4. **Permission strings are assumed** from the reference (`users.view`, `consignments.view`). The corporate API may name them differently, which would render an empty sidebar.
5. **Multi-company users** — `POST /switch-company` exists, so a user may belong to several corporates. If `corporates` is a list, a company picker belongs between login and dashboard. Not yet in any phase.
6. **The corporate token may differ from the login token** — the collection keeps `corpLoginToken` separate from `loginToken`. If `/corporate/*` rejects the login token, `switch-company` is required after all.
