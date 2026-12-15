# Phase 16 — Requests: duplicate check, date rules, errors on the page

Status: 🟡 Mostly done. Source: live API docs, "Create a consignment request"
(pasted 15 Dec).

## Done

- **Duplicate booking (`confirm_duplicate`)**: the same booking (booking
  party, shipper reference, receiver, declared value) sent again within 60 s
  answers 422 under `confirm_duplicate`. The create page now asks "Book this
  shipment again?"; "Yes, book again" resends the same values with
  `confirm_duplicate: true`. Closing the question books nothing.
- **Date rules** (from the same docs):
  - ship date not in the past (create only; the edit docs say nothing, and
    an old request may already be past)
  - pickup time not before the ship date
  - preferred delivery time after the pickup time (or not before the ship
    date when there is no pickup)
- **Server errors stay on the page**: a 422 used to show nothing (the toast
  was skipped and the form only showed non-422 errors). The form now lists
  the server's messages above the buttons, on create and edit.

Files: `consignments/request/schema.ts` (`consignmentCreateSchema`),
`_components/consignment-form.tsx` (`shipDateNotPast`, `ServerErrorSummary`),
`_hooks/use-save-consignment-request.ts`, `types.ts`,
`create/confirm/_components/confirm-request-view.tsx`.

- **Sent back + Resubmit (FE-107)**: when a request is MODIFICATION_REQUIRED
  (by DPNEX) or MODIFICATION_REQUIRED_BY_CORPORATE, an amber banner at the
  top of the request says who sent it back and why (the note on the newest
  matching entry of `GET …/logs`), with "Edit request" and "Resubmit".
  Resubmit asks "What did you change?" (3–500 chars) and calls
  `POST …/consignmentrequests/{id}/resubmit`. Shown with the edit permission.
- **History**: the request page now shows its full history from `…/logs`.
- **Reason required (FE-106)**: in Update status, choosing a reject or
  send-back status (REJECTED, MODIFICATION_REQUIRED, ADDRESS_MODIFICATION_REQUIRED,
  with or without _BY_CORPORATE) makes the comment a required "Reason"
  (at least 3 characters). Requests and shipments.

Files: `services/consignment-request.service.ts` (`resubmitConsignmentRequest`,
`fetchRequestLogs`), `_hooks/use-resubmit-request.ts`,
`[id]/(detail)/_components/overview/sent-back-banner.tsx`, `overview-tab.tsx`,
both `update-status-dialog.tsx`.

## Not built (needs the backend)

- **CONS-011** (shipment number and stages on a request): the fields
  `shipment_stage`, `pickup_stage`, `consignment_tracking_no` are not in any
  of the collections. Send the docs or a sample response.
- **`last_review`**: needs its docs section.
- The sent-back reason is read from the history notes because the request
  itself has no "reason" field. If backend adds one, switch to it.

## Verify

1. Create a request, then create the exact same one again within a minute →
   "Book this shipment again?". Cancel → nothing booked. Yes → booked.
2. Ship date yesterday → "Ship date cannot be in the past".
3. Pickup time before ship date, or delivery before pickup → error by the field.
4. Force a server 422 (e.g. a too-long shipper reference) → the message shows
   above the buttons.
5. Send a request back (as the company approver) → open it → amber banner
   with the reason. Resubmit with "ok" (2 chars) → error; with a real note →
   toast, banner gone, status moves on, History shows the note.
6. Update status → pick "Rejected by corporate" with no comment → "Give the
   reason".
