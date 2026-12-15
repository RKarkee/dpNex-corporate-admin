/**
 * Display helpers for bill lines and bills, shared by Billing → Invoice and a
 * shipment's Billing tab.
 */

/**
 * A charge name the API sends as a code (`FUEL_SURCHARGE`) becomes words
 * ("Fuel surcharge"); a name that already reads as words is left alone
 * (QA FE-139: no capital-letter codes on screen).
 */
export function chargeName(particular: string | null | undefined): string {
  const text = String(particular ?? "").trim();
  if (!/^[A-Z0-9]+(?:_[A-Z0-9]+)+$|^[A-Z]{4,}$/.test(text)) return text;
  const words = text.toLowerCase().split("_").filter(Boolean).join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The fields added to bill lines after 6 Oct (Postman "changed APIs"). */
export interface LineFx {
  source_amount?: string | number | null;
  source_currency?: string | null;
  exchange_rate?: string | number | null;
}

/**
 * "USD 40.00 at 133.50" when a line was charged in another currency than the
 * bill; null when it was not.
 */
export function lineSourceText(line: LineFx, billCurrency: string | null | undefined): string | null {
  const from = line.source_currency?.trim().toUpperCase();
  if (!from || from === billCurrency?.trim().toUpperCase()) return null;
  const amount = Number(line.source_amount);
  if (!Number.isFinite(amount)) return null;
  const rate = Number(line.exchange_rate);
  const amountText = `${from} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return Number.isFinite(rate) && rate > 0
    ? `${amountText} at ${rate.toLocaleString(undefined, { maximumFractionDigits: 6 })}`
    : amountText;
}

/** A bill that is not an ordinary bill (e.g. an opening balance) says so. */
export function billTypeLabel(invoice: {
  invoice_type?: string | null;
  invoice_type_label?: string | null;
}): string | null {
  if (!invoice.invoice_type || invoice.invoice_type === "BILL") return null;
  return invoice.invoice_type_label?.trim() || "Opening balance";
}
