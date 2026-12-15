# Phase 19 — Pickups and tickets

**Status:** in progress — driver name and activity timelines code complete; ticket reopen (FE-118) waits for the docs section. `tsc` and `eslint` pass (0 errors).

## API check (done first)

| Endpoint | Source | Used for |
|---|---|---|
| `GET /corporate/pickuprequests` (filters) | Live docs, pasted 15 Dec | Pickup filters — done, see the Phase 17 file |
| `assigned_to_user` on pickups | Postman "changed APIs" (added after 6 Oct). The detail sample also shows `assigned_to` as an object with `name` and `phone`; older code read it as a string | Driver name and phone |
| `GET /corporate/pickuprequests/{id}/logs` | Postman: `timestamp`, `action`, `actor {name}`, `context {attributes, old}` | Pickup activity |
| `GET /corporate/supporttickets/{id}/logs` | Postman: `performed_at`, `event`, `event_code`, `performed_by`, `remarks` | Ticket activity |
| `POST /corporate/supporttickets/{id}/reopen` | **Live docs only** ("Reopen a ticket that is not solved") — fields not yet seen | FE-118, waiting |

## What changed

### Driver on pickups
`pickup-requests/types.ts` → `driverOf(pickup)` reads `assigned_to_user`, else `assigned_to` (object or plain name).
- **List:** the Vehicle column is now "Vehicle / driver", with the driver's name or "No driver yet" under the vehicle.
- **Detail:** the "Assigned" field is now **Driver**: name, phone as a tap-to-call link, and when they were assigned.

### Activity timelines
New shared `shared/components/activity-log.tsx`: reads `…/{id}/logs`, newest entries as the API orders them, 15 per page with pagination. Shows what happened, who, when, remarks, and for pickups the before → after of status, vehicle, date, time, weight and boxes. Fails quietly ("could not be loaded") so the page stays usable.
- **Pickup detail:** under the pickup.
- **Ticket detail:** under the conversation.

Requests and shipments already show their events from the detail response ("Events" card), so no second timeline there.

## Verify
1. Pickup list: a pickup with a driver shows the name under the vehicle; one without shows "No driver yet".
2. Pickup detail: Driver shows name and phone (tap to call); Activity lists created/updated entries with changes.
3. Ticket detail: Activity appears under the conversation.

## Open
- **FE-118** — needs the live docs section for `POST /corporate/supporttickets/{id}/reopen` (and confirmation of close and reply on a RESOLVED ticket).


## FE-118 — Reopen a ticket (done 15 Dec)

From the live docs: `POST /corporate/supporttickets/{id}/reopen` with
`{ message }`. Only the person who raised it, within 7 days
(`support.reopen_days`) of it being resolved, also when already closed. It
goes back to first-line support.

- "Reopen ticket" in the ticket header when: status RESOLVED or CLOSED, raised
  by you, and resolved less than 7 days ago. The server checks again; its
  reason shows in the dialog if it refuses.
- Dialog asks "What is still wrong?" (required).
- The closed-ticket note in the thread now points to Reopen.

Files: `support-ticket.service.ts` (`reopenSupportTicket`),
`_hooks/use-reopen-support-ticket.ts`, `types.ts` (`canReopen`),
`[id]/_components/reopen-ticket-dialog.tsx`, `[id]/page.tsx`.

Verify: resolve a ticket you raised → Reopen shows → send empty → error →
send a message → toast, status back to open. A ticket raised by someone else
or resolved over 7 days ago → no button.
