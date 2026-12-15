# Phase 18 — Billing: report a payment, proforma, bill details, statement

Status: 🟡 Mostly done. Two items wait on the API docs (see "Not built").

Every call below was checked against the Postman "New APIs" / "Changed APIs
since 2026-10-06" collections before building.

## What changed

### FE-152 — "I have paid this" (Billing → Invoices → a bill)

- `POST /corporate/billing/invoices/{id}/payment-submissions` — report a payment.
  Fields: `amount`, `payment_channel` (BANK_TRANSFER / QR / CHEQUE),
  `bank_name`, `transaction_id`, `instrument_number` (cheques only),
  `payment_date`, `remarks`, `proof` (file → sent as multipart),
  `idempotency_key` (one per opened dialog, so a double click or a retry
  cannot report twice). `payment_source: "BANK"` is sent with bank transfers.
- `GET /corporate/billing/payment-submissions?invoice_id=…` — "Payments you
  reported" card under the bill, with status (Pending / Confirmed / Rejected /
  Cancelled) and the rejection reason.
- `POST /corporate/billing/payment-submissions/{id}/cancel` — "Withdraw"
  while pending, after a confirm.
- Permission: `process_online_payments`. The button shows only while the bill
  still owes something.
- Checks in the form: amount > 0 and not above what is owed, reference
  required, cheque number required for cheques, date not in the future,
  receipt JPG/PNG/PDF ≤ 5 MB. Server 422s show next to the field.

Files: `billing/invoices/services/payment-submission.service.ts`,
`_hooks/use-payment-submissions.ts`,
`[id]/_components/report-payment-dialog.tsx`,
`[id]/_components/payment-submissions-card.tsx`, `[id]/page.tsx`.

### FE-154 — Proforma (Shipments → a shipment → Billing tab)

- "Download proforma" → `POST /corporate/consignments/{id}/billings`
  with `{ "mode": "PROFORMA" }`, saved as a PDF. Needs `print_billing`.

Files: `consignment-billing.service.ts` (`downloadConsignmentProforma`),
`_hooks/use-download-consignment-proforma.ts`, `_components/billing-tab.tsx`.

### Bill details (both the account bill page and the shipment bill page)

- **Bill type**: `invoice_type` / `invoice_type_label`. An opening-balance bill
  says so under its number, in both bill lists and on the statement.
  Ordinary bills (`BILL`) show nothing extra.
- **Charges in another currency**: lines with `source_currency` different
  from the bill show e.g. "USD 40.00 at 133.50" under the amount.
- **FE-139**: charge names sent as codes (`FUEL_SURCHARGE`) show as words
  ("Fuel surcharge"). Names that are already words are left as they are.

File: `shared/billing/invoice-lines.ts` (`chargeName`, `lineSourceText`,
`billTypeLabel`).

### Statement (Billing → Invoices → Statement)

- "Download PDF" → same call with `format=pdf`.
- "Advance taken off bills" (`totals.advance_deducted`) and "Approved
  adjustments" (`totals.adjustments`) shown under the cards when not zero,
  and added to the CSV.

## Not built (needs the backend)

- **The `adjustments[]` list on the statement**: the collection says only
  "the period's approved notes" and does not list its fields. Send the
  fields (or a sample response) and it is a small addition.
- **Receipts list** (`GET /corporate/billing/payments`): optional, not started.
- `payments[].opening_balance` and `invoices[].advance_amount` are not shown
  yet; tell me if finance wants them on screen.

## Verify

1. As a user with `process_online_payments`, open an unpaid bill → "I have
   paid this". Submit empty → errors by each field. Pick Cheque → cheque
   number appears and is required. Submit a valid report → toast, card
   "Payments you reported" shows it as Pending. Withdraw → confirm → Cancelled.
2. Double-click "Report payment" → only one report is created.
3. A fully paid bill → no "I have paid this" button.
4. Shipment → Billing tab → "Download proforma" saves a PDF (user with
   `print_billing`; the button is hidden without it).
5. A bill with a `FUEL_SURCHARGE`-style line → shows "Fuel surcharge".
6. Statement → "Download PDF" saves a PDF for the chosen dates.
