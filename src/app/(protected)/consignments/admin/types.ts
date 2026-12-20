/**
 * The consignment domain, as `/corporate/consignments` models it.
 *
 * Independent of the Consignment Request module by design — same business
 * objects, different resource, and two shapes that have already diverged:
 *
 * - **Party fields keep their prefix inside the object.** This resource sends
 *   and expects `sender: { sender_first_name }`, not `sender: { first_name }`.
 *   The form mirrors that, so sender and receiver are *not* interchangeable
 *   here the way they are in the request module.
 * - **Updates are `PUT`,** not `PATCH`.
 *
 * Reads stay looser than writes: numbers arrive as strings (`"12.50"`),
 * booleans as padded `"Y "`, and the detail response attaches related resources
 * the list omits. Every type a page renders directly carries an index signature
 * so a field the backend adds tomorrow is data rather than a type error.
 */

/* -------------------------------------------------------------------------- */
/* Shared enums                                                               */
/* -------------------------------------------------------------------------- */

export const YES_NO = ["Y", "N"] as const;
export type YesNo = (typeof YES_NO)[number];

export const YES_NO_OPTIONS = [
  { value: "Y", label: "Yes" },
  { value: "N", label: "No" },
] as const;

/**
 * A party's address type (REGISTERED, RESIDENT, …). The vocabulary is the
 * `customer_address_type` meta control's, not a list kept here — so a type the
 * API adds is usable without a deploy. Replaces the old Y/N `is_resident`.
 */
export type PartyAddressType = string;

/** Sourced from the `consignment_urgency` meta control, not a fixed list. */
export type UrgencyLevel = string;

/* -------------------------------------------------------------------------- */
/* Check rates                                                                */
/* -------------------------------------------------------------------------- */

/**
 * What `/corporate/check-rates` is asked.
 *
 * No `customer_id` or `customer_type`: the reference admin portal picks a
 * customer here because it serves every corporate at once. This portal is
 * already scoped by `X-Corporate-Code`, so both are implied.
 */
export interface CheckRatesPayload {
  receiver_country: string;
  receiver_state: string;
  receiver_state_name: string;
  receiver_city: string;
  receiver_zip: string;
  package_type: string;
  total_weight: number;
  /** From `/meta` `rate_check_item_types`; only sent once the user picks one. */
  item_type?: string;
  /** Optional delivery address lines — only sent when filled in. */
  receiver_address_1?: string;
  receiver_address_2?: string;
  /** Every box being priced; `total_weight` is their summed weight. */
  boxes: QuotedBox[];
}

/**
 * One box as priced on the rate-check step. Carried to the create step so the
 * form starts with the boxes the chosen quote was calculated for.
 */
export interface QuotedBox {
  weight: number;
  length: number;
  width: number;
  height: number;
}

export interface SurchargeDetail {
  id: number;
  code: string;
  type: string;
}

/**
 * One quote. Passed to the create endpoint whole, as `selected_rate` — the
 * backend re-prices against the exact object it issued, so nothing here may be
 * trimmed on the way through the confirm step.
 */
export interface RateOption {
  customer_rate_id: number;
  agent_rate_zone_id: number;
  zone_code?: string;
  zone_name?: string;
  surcharge_ids: number[];
  surcharge_details: SurchargeDetail[];
  agent_code: string;
  via_code: string;
  integrator_code: string;
  integrator_group_code?: string;
  service_code: string;
  service_desc?: string;
  currency: string;
  transit_days: number;
  eta_date: string;
  base_amount: string;
  surcharge_amount: string;
  total_amount: string;
  /** The quote in the system currency (NPR) as the API converted it; null when no approved rate that day (UAT007). */
  in_system_currency?: {
    currency: string;
    base_amount: string;
    surcharge_amount: string;
    total_amount: string;
    exchange_rate: string;
    rate_date: string;
  } | null;
}

export interface CheckRatesResult {
  rates: RateOption[];
}

/* -------------------------------------------------------------------------- */
/* Write payloads — note the retained prefixes                                */
/* -------------------------------------------------------------------------- */

export interface ConsignmentSender {
  sender_first_name: string;
  sender_last_name: string;
  sender_company?: string;
  sender_email: string;
  sender_country: string;
  sender_state: string;
  sender_state_name?: string;
  sender_city: string;
  sender_zip: string;
  sender_address_1: string;
  sender_address_2?: string;
  sender_phone: string;
  sender_telephone?: string;
  sender_telephone_ext?: string;
  sender_address_type: PartyAddressType;
  sender_save_address: YesNo;
}

export interface ConsignmentReceiver {
  receiver_first_name: string;
  receiver_last_name: string;
  receiver_company?: string;
  receiver_email: string;
  receiver_country: string;
  receiver_state: string;
  receiver_state_name?: string;
  receiver_city: string;
  receiver_zip: string;
  receiver_address_1: string;
  receiver_address_2?: string;
  receiver_phone: string;
  receiver_telephone?: string;
  receiver_telephone_ext?: string;
  receiver_address_type: PartyAddressType;
  receiver_save_address: YesNo;
  receiver_latitude?: number;
  receiver_longitude?: number;
}

export interface ConsignmentItemPayload {
  item_name: string;
  item_hs_code?: string;
  item_material?: string;
  item_manufacturer?: string;
  item_gender?: string;
  quantity: number;
  item_quantity_code: string;
  item_rate: number;
  item_total_amount: number;
  item_currency: string;
}

export interface ConsignmentBoxPayload {
  box_no: number;
  weight: number;
  volumetric_weight?: number;
  length?: number;
  width?: number;
  height?: number;
  no_of_pcs: number;
  goods_desc: string;
  hs_code?: string;
  quantity_code: string;
  declared_currency: string;
  declared_value: number;
  items: ConsignmentItemPayload[];
}

/**
 * The create body.
 *
 * `customer_id` and `corporate_id` are deliberately absent. The reference admin
 * portal sends both because it operates across corporates; here the
 * `X-Corporate-Code` header already scopes the request, and sending an id would
 * let a typo target the wrong corporate.
 */
export interface CreateConsignmentPayload {
  agent_code: string;
  via_code: string;
  integrator_code: string;
  integrator_group_code: string;
  service_code: string;
  /** The quote the user picked, exactly as check-rates returned it. */
  selected_rate: RateOption;
  package_type: string;

  sender: ConsignmentSender;
  receiver: ConsignmentReceiver;
  boxes: ConsignmentBoxPayload[];

  ship_date: string;
  need_pickup: YesNo;
  pickup_time?: string;
  preferred_delivery_time?: string;
  pickup_note?: string;
  delivery_note?: string;

  product_type?: string;
  consignment_hs_code?: string;
  consignment_goods_desc: string;
  declared_value: number;
  declared_currency: string;

  nature_of_goods: string;
  shipper_reference_code?: string;

  send_updates: YesNo;
  have_hscode: YesNo;
}

/** The `PUT` body — the full record minus the quote. */
export type UpdateConsignmentPayload = Omit<
  CreateConsignmentPayload,
  "selected_rate" | "service_code"
> & {
  /** Left out when the stored record has none — an edit never invents one. */
  service_code?: string;
};

/* -------------------------------------------------------------------------- */
/* Read shapes                                                                */
/* -------------------------------------------------------------------------- */

/** A row in the list. Extra keys allowed so a new column is data, not an error. */
export interface ConsignmentListItem {
  id: number;
  request_tracking_id?: string;
  tracking_number?: string;
  package_type: string;
  urgency: string;
  ship_date: string;
  status: string;
  no_of_boxes?: number;
  customer?: string | { name?: string } | null;
  customer_name?: string | null;
  /** Where the row may move next — drives the list's Update Status action. */
  next_statuses?: NextStatusOption[];
  sender?: {
    sender_company?: string | null;
    sender_city?: string | null;
    sender_country?: string | null;
    sender_state_name?: string | null;
    [key: string]: unknown;
  };
  receiver?: {
    receiver_company?: string | null;
    receiver_city?: string | null;
    receiver_country?: string | null;
    receiver_state_name?: string | null;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface ConsignmentBoxItemDetail {
  id?: number;
  item_name: string;
  item_hs_code?: string | null;
  item_material?: string | null;
  item_manufacturer?: string | null;
  item_gender?: string | null;
  /** Read as `item_quantity`; written as `quantity`. The mappers bridge it. */
  item_quantity: string | number;
  item_quantity_code: string;
  item_rate: string | number;
  item_total_amount: string | number;
  item_currency: string;
  [key: string]: unknown;
}

export interface ConsignmentBoxDetail {
  id?: number;
  box_no: number;
  weight: string | number;
  volumetric_weight?: string | number | null;
  /** Nested on read, flat (`length`/`width`/`height`) on write. */
  dimensions?: {
    length?: string | number | null;
    width?: string | number | null;
    height?: string | number | null;
    girth?: string | number | null;
  } | null;
  no_of_pcs: number;
  quantity_code: string;
  goods_desc: string;
  hs_code?: string | null;
  declared_value: string | number;
  declared_currency: string;
  items?: ConsignmentBoxItemDetail[];
  [key: string]: unknown;
}

/** A related resource the detail endpoint may expand — agent, via, service… */
export type RelatedResource = Record<string, unknown> | null;

export interface ConsignmentDetail {
  id: number;
  request_tracking_id?: string;
  tracking_number?: string;
  agent_code?: string | null;
  via_code?: string | null;
  integrator_code?: string | null;
  integrator_group_code?: string | null;
  service_code?: string | null;
  package_type: string;
  urgency: string;

  user?: RelatedResource;
  customer?: RelatedResource;
  corporate?: RelatedResource;
  assigned_to?: RelatedResource;
  agent?: RelatedResource;
  via?: RelatedResource;
  integrator?: RelatedResource;
  service?: RelatedResource;
  package?: RelatedResource;
  charges?: Record<string, unknown>[];
  events?: Record<string, unknown>[];

  sender: Record<string, unknown>;
  receiver: Record<string, unknown>;
  boxes?: ConsignmentBoxDetail[];
  no_of_boxes?: number | null;

  ship_date: string;
  need_pickup: string;
  pickup_time?: string | null;
  preferred_delivery_time?: string | null;
  pickup_note?: string | null;
  delivery_note?: string | null;

  product_type?: string | null;
  consignment_hs_code?: string | null;
  consignment_goods_desc?: string | null;
  declared_value: string | number;
  declared_currency: string;

  nature_of_goods?: string | null;
  shipper_reference_code?: string | null;
  status: string;
  status_label?: string | null;
  /** Where this consignment may legally move next, already labelled by the API. */
  next_statuses?: NextStatusOption[];
  send_updates: string;
  have_hscode: string;
  qr_data?: string | null;

  /** Who holds the current workflow task — `null` means nobody yet (Assign, not Reassign). */
  current_assignee_id?: number | null;
  current_assignment?: AssignmentHistoryEntry | null;
  assignment_histories?: AssignmentHistoryEntry[];

  /*
   * Record-level gates: whether *this* consignment, in its current state,
   * accepts the action. Paired with the user's own permission wherever both exist.
   */
  can_update_sender?: boolean;
  can_update_receiver?: boolean;
  can_update_tracking_status?: boolean;
  can_add_charges?: boolean;
  can_update_charges?: boolean;
  [key: string]: unknown;
}

export interface ConsignmentDetailResult {
  consignment: ConsignmentDetail;
  boxes: ConsignmentBoxDetail[];
}

/* -------------------------------------------------------------------------- */
/* Box and item sub-resource payloads                                         */
/* -------------------------------------------------------------------------- */

/** Every field optional — the dialog sends only what it collected. */
export interface BoxWritePayload {
  box_no?: number;
  weight?: number;
  volumetric_weight?: number;
  length?: number;
  width?: number;
  height?: number;
  no_of_pcs?: number;
  goods_desc?: string;
  hs_code?: string;
  quantity_code?: string;
  declared_currency?: string;
  declared_value?: number;
  items?: ItemWritePayload[];
}

export interface ItemWritePayload {
  item_name: string;
  item_hs_code?: string;
  item_material?: string;
  item_manufacturer?: string;
  item_gender?: string;
  quantity?: number;
  item_quantity_code?: string;
  item_rate?: number;
  item_total_amount?: number;
  item_currency?: string;
}

/** One entry of `next_statuses` — the API supplies both code and copy. */
export interface NextStatusOption {
  value: string;
  label: string;
}

/* -------------------------------------------------------------------------- */
/* Workflow actions                                                           */
/* -------------------------------------------------------------------------- */

/** A user as the workflow endpoints embed one — `name` is often null. */
export interface WorkflowPerson {
  id?: number;
  name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  [key: string]: unknown;
}

/** One entry of `assignment_histories` (and the shape of `current_assignment`). */
export interface AssignmentHistoryEntry {
  id: number;
  workflow_task_code?: string | null;
  workflow_task_name?: string | null;
  assigned_to?: WorkflowPerson | null;
  assigned_by?: WorkflowPerson | null;
  assigned_at?: string | null;
  assigned_role?: string | null;
  seen_at?: string | null;
  completed_at?: string | null;
  remarks?: string | null;
  /** Human-readable, e.g. "2 weeks 4 days 11 hours" — null until that stage happens. */
  ack_duration?: string | null;
  response_duration?: string | null;
  active_work_duration?: string | null;
  ownership_duration?: string | null;
  [key: string]: unknown;
}

/** One entry of `events` — the activity log. */
export interface ConsignmentEventEntry {
  id: number;
  task_code?: string | null;
  event?: string | null;
  event_code?: string | null;
  performed_by?: WorkflowPerson | null;
  performed_at?: string | null;
  remarks?: string | null;
  [key: string]: unknown;
}

/** `POST …/updatestatus`. Place fields only with `have_new_location: "Y"`. */
export interface UpdateStatusPayload {
  status: string;
  have_new_location: YesNo;
  comments?: string;
  location?: string;
  country?: string;
  /** The readable state name, not the picker's iso2 code. */
  state?: string;
  city?: string;
  location_date?: string;
  arrived_at?: string;
  moved_at?: string;
  /** Only for `FORWARDED_WITH`, and then always with `new_tracking_no`. */
  forwarder_code?: string;
  new_tracking_no?: string;
  // Documented but deliberately not collected yet — uncomment together with
  // the matching fields in update-status-dialog.tsx.
  // type?: "CONSIGNMENT" | "REQUEST";
  // tracking_no?: string;
}

/** `POST …/events`. */
export interface CreateEventPayload {
  event_code: string;
}

/** `POST …/assign` — for a request nobody holds yet. */
export interface AssignPayload {
  task_code: string;
  assigned_to: number;
}

/** `POST …/reassign` — for a request someone already holds. */
export interface ReassignPayload {
  assigned_to: number;
  reason: string;
}

/**
 * `POST …/cancel`. The reason is recorded against the record and shown in its
 * history — 3 to 500 characters.
 */
export interface CancelPayload {
  reason: string;
}

/* -------------------------------------------------------------------------- */
/* Remote address + weight/dimension checks                                   */
/* -------------------------------------------------------------------------- */

/**
 * The routing a consignment is priced against. It is not a form field: create
 * takes it from the chosen quote, edit from the stored record. Both checks
 * below need it.
 */
export interface ShipmentRouting {
  viaCode: string;
  integratorCode: string;
  packageType: string;
}

/** `POST /corporate/consignments/check-remote-address`. */
export interface CheckRemoteAddressPayload {
  receiver_country: string;
  receiver_state: string;
  receiver_city: string;
  receiver_zip: string;
  via_code: string;
  integrator_code: string;
  address_type: "receiver";
}

/** `data.remote_check` of that response. */
export interface RemoteAddressCheckResult {
  address_type: string;
  is_remote: boolean;
  matched_rule_id: number | null;
  match_scope: string | null;
  applies_to: string | null;
  remote_charge_adjustment: number | string | null;
  fuel_charge_adjustment: number | string | null;
  total_extra_charge: number | string | null;
  display_message: string | null;
  customer_message: string | null;
  origin_surcharge: string | null;
  destination_surcharge: string | null;
  priority: number | null;
}

/** `POST /corporate/consignments/calculate-weight-dimension` — one box. */
export interface CalculateWeightDimensionPayload {
  box_no: number;
  via_code: string;
  integrator_code: string;
  package_type: string;
  receiver_country: string;
  receiver_state: string;
  receiver_city: string;
  receiver_zip: string;
  weight: number;
  length: number;
  width: number;
  height: number;
}

/** One row of that response's `data` array — matched back by `box_no`. */
export interface WeightDimensionCheckResult {
  box_no: number;
  weights: {
    actual_weight: number | string;
    volumetric_weight: number | string;
    valid_weight: number | string;
    /** Current key. */
    quantity_code?: string;
    /** Older name for `quantity_code`. */
    unit?: string;
    divisor: number | string;
  };
  oversize_exception: string | null;
  overweight_exception: string | null;
  exception_types: string[];
}
