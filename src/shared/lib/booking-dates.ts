/**
 * Booking dates (UAT010): the system's rules for a new or edited booking,
 * checked here before sending and used for the pickers' lower limits.
 *
 *   ship_date                today or later
 *   pickup_time              not in the past, not before the ship date
 *   preferred_delivery_time  not in the past, after the pickup time
 *                            (or not before the ship date when there is no pickup)
 *
 * Editing an old booking may send its stored date back unchanged, so a value
 * equal to the one already saved is never refused here (the server allows
 * the same). Times are compared in the user's own time as the inputs hold
 * them: "YYYY-MM-DD" and "YYYY-MM-DDTHH:mm".
 */

export interface BookingDates {
  ship_date?: string | null;
  need_pickup?: string | null;
  pickup_time?: string | null;
  preferred_delivery_time?: string | null;
}

export type BookingDateField = "ship_date" | "pickup_time" | "preferred_delivery_time";

export interface BookingDateIssue {
  field: BookingDateField;
  message: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Today in local time, "YYYY-MM-DD". */
export function todayLocal(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Now in local time, "YYYY-MM-DDTHH:mm" (a datetime-local value). */
export function nowLocal(now: Date = new Date()): string {
  return `${todayLocal(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/** "2026-12-18 10:00" / "2026-12-18T10:00:00" → "2026-12-18T10:00"; "" when empty. */
export function normalizeDateTime(value?: string | null): string {
  const text = (value ?? "").trim();
  if (!text) return "";
  return text.replace(" ", "T").slice(0, 16);
}

const normalizeDate = (value?: string | null) => (value ?? "").trim().slice(0, 10);

const later = (a: string, b: string) => (a > b ? a : b);

/** The date rules' problems, each with the field it belongs to. */
export function bookingDateIssues(values: BookingDates, original?: BookingDates | null): BookingDateIssue[] {
  const issues: BookingDateIssue[] = [];
  const today = todayLocal();
  const now = nowLocal();

  const ship = normalizeDate(values.ship_date);
  const pickup = values.need_pickup === "N" ? "" : normalizeDateTime(values.pickup_time);
  const delivery = normalizeDateTime(values.preferred_delivery_time);

  const unchanged = (field: BookingDateField, value: string) => {
    if (!original) return false;
    const stored = field === "ship_date" ? normalizeDate(original[field]) : normalizeDateTime(original[field]);
    return stored !== "" && stored === value;
  };

  if (ship && ship < today && !unchanged("ship_date", ship)) {
    issues.push({ field: "ship_date", message: "The ship date cannot be in the past." });
  }

  if (pickup) {
    if (pickup < now && !unchanged("pickup_time", pickup)) {
      issues.push({ field: "pickup_time", message: "The pickup time cannot be in the past." });
    } else if (ship && pickup.slice(0, 10) < ship) {
      issues.push({ field: "pickup_time", message: "The pickup time cannot be before the ship date." });
    }
  }

  if (delivery) {
    if (delivery < now && !unchanged("preferred_delivery_time", delivery)) {
      issues.push({ field: "preferred_delivery_time", message: "The preferred delivery time cannot be in the past." });
    } else if (pickup && delivery <= pickup) {
      issues.push({ field: "preferred_delivery_time", message: "The preferred delivery time must be after the pickup time." });
    } else if (!pickup && ship && delivery.slice(0, 10) < ship) {
      issues.push({ field: "preferred_delivery_time", message: "The preferred delivery time must be after the ship date." });
    }
  }

  return issues;
}

/**
 * The earliest value each picker offers: no day before today, the pickup from
 * the ship date, the delivery after the pickup (or from the ship date). A
 * stored older value stays selectable when editing.
 */
export function bookingDateLimits(values: BookingDates, original?: BookingDates | null) {
  const today = todayLocal();
  const now = nowLocal();
  const ship = normalizeDate(values.ship_date);
  const pickup = values.need_pickup === "N" ? "" : normalizeDateTime(values.pickup_time);

  const keepOlder = (limit: string, stored: string) => (stored && stored < limit ? stored : limit);

  const shipMin = keepOlder(today, normalizeDate(original?.ship_date));
  const pickupMin = keepOlder(later(now, ship ? `${ship}T00:00` : now), normalizeDateTime(original?.pickup_time));
  const deliveryFloor = pickup || (ship ? `${ship}T00:00` : now);
  const deliveryMin = keepOlder(later(now, deliveryFloor), normalizeDateTime(original?.preferred_delivery_time));

  return { shipMin, pickupMin, deliveryMin };
}
