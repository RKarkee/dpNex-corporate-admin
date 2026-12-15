import type { MutationResult } from "@/shared/api/http/create-client";
import { privateApiClient } from "@/shared/api/private-client";

/**
 * Customer payment submissions (QA FE-152), from the Postman "New APIs since
 * 2026-10-06" collection:
 *
 *   GET  /corporate/billing/payment-submissions?invoice_id=&status=&per_page=
 *   POST /corporate/billing/invoices/{invoice}/payment-submissions
 *   POST /corporate/billing/payment-submissions/{id}/cancel
 *
 * Reporting a payment does not mark the bill paid: DPNEX staff check it
 * against the bank and confirm it (the receipt then appears under payments)
 * or reject it with a reason. Reading needs `view_billing`; reporting and
 * withdrawing need `process_online_payments`.
 */

export type PaymentChannel = "BANK_TRANSFER" | "QR" | "CHEQUE";

export interface PaymentSubmission {
  id: number;
  status: "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED" | (string & {});
  status_label?: string | null;
  invoice_id: number;
  amount: string;
  currency: string;
  payment_channel: string;
  bank_name?: string | null;
  transaction_id?: string | null;
  instrument_number?: string | null;
  payment_date?: string | null;
  remarks?: string | null;
  has_proof?: boolean;
  proof_url?: string | null;
  payment_id?: number | null;
  review_note?: string | null;
  reviewed_at?: string | null;
  created_at?: string | null;
}

export interface ReportPaymentInput {
  amount: string;
  payment_channel: PaymentChannel;
  bank_name: string;
  transaction_id: string;
  /** Required for a cheque. */
  instrument_number: string;
  /** yyyy-mm-dd, not after today. */
  payment_date: string;
  remarks: string;
  /** jpg, png or pdf, up to 5 MB. */
  proof: File | null;
  /** One per opened dialog, so a retry returns the first submission. */
  idempotency_key: string;
}

export async function listPaymentSubmissions(
  invoiceId: number | string,
  signal?: AbortSignal,
): Promise<PaymentSubmission[]> {
  const { items } = await privateApiClient.paginated<PaymentSubmission>(
    "/corporate/billing/payment-submissions",
    {
      unwrap: "paymentsubmissions",
      params: { invoice_id: invoiceId, per_page: 100 },
      silent: true,
      signal,
    },
  );
  return items;
}

/**
 * JSON without a receipt; multipart/form-data with one (the same fields plus
 * `proof`). `payment_source` is sent as BANK for a bank transfer, as in the
 * documented sample; left out otherwise.
 */
export function reportPayment(
  invoiceId: number | string,
  input: ReportPaymentInput,
): Promise<MutationResult> {
  const fields: Record<string, string> = {
    amount: input.amount.trim(),
    payment_channel: input.payment_channel,
    transaction_id: input.transaction_id.trim(),
    payment_date: input.payment_date,
    idempotency_key: input.idempotency_key,
  };
  if (input.payment_channel === "BANK_TRANSFER") fields.payment_source = "BANK";
  if (input.bank_name.trim()) fields.bank_name = input.bank_name.trim();
  if (input.payment_channel === "CHEQUE") fields.instrument_number = input.instrument_number.trim();
  if (input.remarks.trim()) fields.remarks = input.remarks.trim();

  let body: Record<string, string> | FormData = fields;
  if (input.proof) {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.set(key, value);
    form.set("proof", input.proof);
    body = form;
  }

  return privateApiClient.mutate(
    "POST",
    `/corporate/billing/invoices/${invoiceId}/payment-submissions`,
    body,
    // 422s land on the dialog's fields.
    { silent: true },
  );
}

export function cancelPaymentSubmission(id: number | string): Promise<MutationResult> {
  return privateApiClient.mutate(
    "POST",
    `/corporate/billing/payment-submissions/${id}/cancel`,
    undefined,
  );
}
