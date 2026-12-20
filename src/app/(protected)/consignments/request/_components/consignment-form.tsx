"use client";

import * as React from "react";
import Link from "next/link";
import { useForm, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Send, UserRound, UsersRound } from "lucide-react";

import { isApiError } from "@/shared/api/errors";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { RemoteAddressBanner } from "@/shared/components/ui/remote-address-banner";
import { toastFormErrors } from "@/shared/lib/form-error-summary";
import { placeBookingServerErrors } from "@/shared/lib/booking-server-errors";

import {
  consignmentFormSchemaWithDates,
  type ConsignmentFormInput,
  type ConsignmentFormValues,
} from "../schema";
import { useCheckRemoteAddress } from "../_hooks/use-check-remote-address";
import type { QuotedBox, ShipmentRouting } from "../types";
import { AddressFields } from "./address-fields";
import { BoxesFields } from "./boxes-fields";
import { FieldGroup } from "./field-shell";
import { ShipmentDetailsFields } from "./shipment-details-fields";

/**
 * The consignment form — used to create a request after a rate is chosen, and
 * to edit an existing one.
 *
 * One component for both, because the fields, the validation and the layout
 * are the same in each case. Only the submit label and where "cancel" goes
 * differ, and those are props. The two flows differ *around* the form — create
 * arrives with a quote, edit arrives with a record — and that is handled by
 * the pages, which pass different `defaultValues` and a different `onSubmit`.
 *
 * Controlled by react-hook-form rather than `FormData`, unlike the user form
 * next door: this one has nested arrays (boxes, and items within them) that
 * need add and remove, and a dozen comboboxes that have no DOM value to read
 * back.
 */

export interface ConsignmentFormProps {
  /**
   * The schema's *input* type — what the controls hold. A mapper's output
   * (where every number really is a number) satisfies it.
   */
  defaultValues: ConsignmentFormInput;
  /** Receives the validated output, ready for the payload builders. */
  onSubmit: (values: ConsignmentFormValues) => void;
  submitting: boolean;
  submitLabel: string;
  /** Shown while submitting, in place of `submitLabel`. */
  submittingLabel: string;
  cancelHref: string;
  /**
   * Via, integrator and package type this consignment is priced against —
   * from the chosen quote on create, from the stored record on edit. Not form
   * fields, but the remote-address and weight checks need them.
   */
  routing: ShipmentRouting;
  /** The failed mutation — anything that is not a 422 is summarised above the buttons. */
  error?: unknown;
  /**
   * Create only: the boxes the chosen quote was priced on. Their weight check
   * runs straight away, and the form warns once the boxes stop matching.
   */
  quotedBoxes?: QuotedBox[];
  /**
   * Create: the booking date rules apply in full (no past dates). Edit
   * (false): the stored request's own dates may stay unchanged (UAT010).
   */
  shipDateNotPast?: boolean;
}

export function ConsignmentForm({
  defaultValues,
  onSubmit,
  submitting,
  submitLabel,
  submittingLabel,
  cancelHref,
  routing,
  error,
  quotedBoxes,
  shipDateNotPast = false,
}: ConsignmentFormProps) {
  /** The stored dates when editing; none on create. */
  const originalDates = React.useMemo(
    () =>
      shipDateNotPast
        ? null
        : {
            ship_date: defaultValues.ship_date,
            pickup_time: defaultValues.pickup_time,
            preferred_delivery_time: defaultValues.preferred_delivery_time,
          },
    [shipDateNotPast, defaultValues],
  );
  const schema = React.useMemo(() => consignmentFormSchemaWithDates(originalDates), [originalDates]);
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    setError,
    formState: { errors },
    // `<Input, Context, Output>` — see the note on `ConsignmentFormInput`.
  } = useForm<ConsignmentFormInput, unknown, ConsignmentFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  /**
   * UAT009: a 422's texts under their fields (`sender.sender_phone` → the
   * sender's phone); those with no field here are listed above the buttons.
   */
  const [unplaced, setUnplaced] = React.useState<string[]>([]);
  React.useEffect(() => {
    setUnplaced(
      placeBookingServerErrors(error, "short", (field, message) =>
        setError(field as Path<ConsignmentFormInput>, { type: "server", message }, { shouldFocus: true }),
      ),
    );
  }, [error, setError]);

  const senderCountry = watch("sender.country");
  const senderState = watch("sender.state");
  const receiverCountry = watch("receiver.country");
  const receiverState = watch("receiver.state");
  const receiverCity = watch("receiver.city");
  const receiverZip = watch("receiver.zip");

  // Live remote-address check for the receiver, shown under its address.
  const remoteAddressCheck = useCheckRemoteAddress({
    country: receiverCountry,
    state: receiverState,
    city: receiverCity,
    zip: receiverZip,
    viaCode: routing.viaCode,
    integratorCode: routing.integratorCode,
  });

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit, toastFormErrors)} className="space-y-6">
      {/* A blocked submit names every problem — where and what — rather than
          leaving the user to find a highlighted field that may be off screen. */}
      <ShipmentDetailsFields
        control={control}
        register={register}
        errors={errors}
        watch={watch}
        setValue={setValue}
        originalDates={originalDates}
      />

      <Card className="p-6 sm:p-8">
        <FieldGroup
          title="Sender"
          description="Where the consignment is collected from."
          icon={UserRound}
          className="grid-cols-1 sm:grid-cols-1 lg:grid-cols-1"
        >
          <AddressFields
            namePrefix="sender"
            control={control}
            register={register}
            setValue={setValue}
            errors={errors}
            countryValue={senderCountry}
            stateValue={senderState}
            // A state from the old country cannot survive the change, and a
            // city cannot survive either — clearing them is the only correct
            // state, and the cascading lists reload from the new country.
            onCountryChange={() => {
              setValue("sender.state", "");
              setValue("sender.state_name", "");
              setValue("sender.city", "");
            }}
            onStateChange={() => setValue("sender.city", "")}
          />
        </FieldGroup>
      </Card>

      <Card className="p-6 sm:p-8">
        <FieldGroup
          title="Receiver"
          description="Where the consignment is delivered."
          icon={UsersRound}
          className="grid-cols-1 sm:grid-cols-1 lg:grid-cols-1"
        >
          <AddressFields
            namePrefix="receiver"
            control={control}
            register={register}
            setValue={setValue}
            errors={errors}
            countryValue={receiverCountry}
            stateValue={receiverState}
            onCountryChange={() => {
              setValue("receiver.state", "");
              setValue("receiver.state_name", "");
              setValue("receiver.city", "");
            }}
            onStateChange={() => setValue("receiver.city", "")}
            showGeo
          />
          <RemoteAddressBanner
            status={remoteAddressCheck.status}
            result={remoteAddressCheck.result}
            errorMessage={remoteAddressCheck.errorMessage}
          />
        </FieldGroup>
      </Card>

      <BoxesFields
        control={control}
        register={register}
        setValue={setValue}
        errors={errors}
        routing={routing}
        quotedBoxes={quotedBoxes}
        receiver={{
          country: receiverCountry,
          state: receiverState,
          city: receiverCity,
          zip: receiverZip,
        }}
      />

      {/* What the server refused, kept on the page next to the buttons
          (QA: errors stay on the page). A 422 lists each field's message. */}
      <ServerErrorSummary error={error} unplaced={unplaced} />

      <div className="flex items-center justify-end gap-3">
        <Button variant="outline" asChild>
          <Link href={cancelHref}>Cancel</Link>
        </Button>
        <Button type="submit" disabled={submitting} className="min-w-44">
          {submitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          {submitting ? submittingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}

/**
 * Above the buttons: for a 422, the texts with no field on this form (the
 * rest are under their fields); for any other failure, its message.
 */
function ServerErrorSummary({ error, unplaced }: { error: unknown; unplaced: string[] }) {
  if (!error || !(error instanceof Error)) return null;
  if (isApiError(error) && error.isValidationError) {
    const messages = unplaced;
    if (messages.length === 0 && error.fieldError("confirm_duplicate")) return null;
    return (
      <div role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
        <p className="font-medium">{error.message || "Please check the details below."}</p>
        {messages.length > 0 ? (
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {messages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  }
  return (
    <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {error.message}
    </p>
  );
}
