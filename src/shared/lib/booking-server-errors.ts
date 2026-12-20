import { isApiError } from "@/shared/api/errors";

/**
 * A booking's 422 under its fields (UAT009, rule 1.3). The API names grouped
 * fields with dots: `sender.sender_phone`, `boxes.0.weight`,
 * `boxes.0.items.1.quantity`. Only the fields the booking forms show an error
 * for are placed; every other text is returned for the list above the
 * buttons, so nothing is lost.
 *
 * `partyNames`: "short" when the form names a party field without its prefix
 * (`sender.phone`, the request form), "api" when it uses the API's own name
 * (`sender.sender_phone`, the shipment form).
 */
const PARTY_FIELDS = [
  "first_name", "last_name", "email", "phone", "country", "state", "city",
  "zip", "address_1", "address_type",
];

const TOP_FIELDS = [
  "ship_date", "pickup_time", "preferred_delivery_time", "declared_value",
  "declared_currency", "consignment_goods_desc", "nature_of_goods",
];

const BOX_FIELDS = ["weight", "no_of_pcs", "declared_currency", "declared_value", "goods_desc"];
const ITEM_FIELDS = ["item_name", "item_rate", "item_total_amount", "quantity"];

/** The form's field name for an API key, or null when the form shows no error for it. */
function formFieldFor(key: string, partyNames: "short" | "api"): string | null {
  const party = /^(sender|receiver)\.\1_(.+)$/.exec(key);
  if (party) {
    const [, who = "", name = ""] = party;
    if (!PARTY_FIELDS.includes(name)) return null;
    return partyNames === "short" ? `${who}.${name}` : key;
  }
  if (TOP_FIELDS.includes(key)) return key;
  const item = /^boxes\.\d+\.items\.\d+\.([a-z_]+)$/.exec(key);
  if (item) return ITEM_FIELDS.includes(item[1] ?? "") ? key : null;
  const box = /^boxes\.\d+\.([a-z_]+)$/.exec(key);
  if (box) return BOX_FIELDS.includes(box[1] ?? "") ? key : null;
  return null;
}

/**
 * Puts each placeable text under its field with `place`, and returns the
 * rest. `[]` for a failure that is not a 422.
 */
export function placeBookingServerErrors(
  error: unknown,
  partyNames: "short" | "api",
  place: (field: string, message: string) => void,
): string[] {
  if (!isApiError(error) || !error.isValidationError) return [];
  const entries = Object.entries(error.fieldErrors ?? {});
  if (entries.length === 0) return error.message ? [error.message] : [];
  const leftover: string[] = [];
  for (const [key, texts] of entries) {
    // Answered by its own "book again?" dialog on the create page.
    if (key === "confirm_duplicate") continue;
    const message = (texts ?? []).filter(Boolean).join(" ");
    if (!message) continue;
    const field = formFieldFor(key, partyNames);
    if (field) place(field, message);
    else leftover.push(message);
  }
  return [...new Set(leftover)];
}
