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
  consignmentAdminFormSchemaWithDates,
  type ConsignmentAdminFormInput,
  type ConsignmentAdminFormValues,
} from "../schema";
import { useCheckRemoteAddress } from "../_hooks/use-check-remote-address";
import type { QuotedBox, ShipmentRouting } from "../types";
import { AddressFields } from "./address-fields";
import { BoxesFields } from "./boxes-fields";
import { FieldGroup } from "./field-shell";
import { ShipmentDetailsFields } from "./shipment-details-fields";

/**
 * The consignment form — used to create against a chosen rate, and to edit an
 * existing consignment.
 *
 * One component for both, because the fields, the validation and the layout are
 * the same in each case. Only the submit label and where "cancel" goes differ,
 * and those are props. The two flows differ *around* the form — create arrives
 * with a quote, edit arrives with a record — and the pages handle that by
 * passing different `defaultValues` and a different `onSubmit`.
 *
 * There is no customer or corporate field. The reference admin portal has both
 * because it operates across every corporate; here `X-Corporate-Code` scopes
 * the request, so the API decides who this belongs to.
 */

export interface ConsignmentFormProps {
  /**
   * The schema's *input* type — what the controls hold. A mapper's output
   * (where every number really is a number) satisfies it.
   */
  defaultValues: ConsignmentAdminFormInput;
  /** Receives the validated output, ready for the payload builders. */
  onSubmit: (values: ConsignmentAdminFormValues) => void;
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
  /** The failed mutation — anything not a 422 is summarised above the buttons. */
  error?: unknown;
  /**
   * Create only: the boxes the chosen quote was priced on. Their weight check
   * runs straight away, and the form warns once the boxes stop matching.
   */
  quotedBoxes?: QuotedBox[];
  /** Edit: the stored shipment's own dates may stay unchanged (UAT010). */
  editing?: boolean;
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
  editing = false,
}: ConsignmentFormProps) {
  /** The stored dates when editing; none on create. */
  const originalDates = React.useMemo(
    () =>
      editing
        ? {
            ship_date: defaultValues.ship_date,
            pickup_time: defaultValues.pickup_time,
            preferred_delivery_time: defaultValues.preferred_delivery_time,
          }
        : null,
    [editing, defaultValues],
  );
  const schema = React.useMemo(() => consignmentAdminFormSchemaWithDates(originalDates), [originalDates]);
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    setError,
    formState: { errors },
    // `<Input, Context, Output>` — see the note on `ConsignmentAdminFormInput`.
  } = useForm<ConsignmentAdminFormInput, unknown, ConsignmentAdminFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  /**
   * UAT009: a 422's texts under their fields (this form uses the API's own
   * names, `sender.sender_phone`); those with no field here are listed above
   * the buttons. (The save hook stays quiet on 422s and leaves them here.)
   */
  const [unplaced, setUnplaced] = React.useState<string[]>([]);
  React.useEffect(() => {
    setUnplaced(
      placeBookingServerErrors(error, "api", (field, message) =>
        setError(field as Path<ConsignmentAdminFormInput>, { type: "server", message }, { shouldFocus: true }),
      ),
    );
  }, [error, setError]);

  const senderCountry = watch("sender.sender_country");
  const senderState = watch("sender.sender_state");
  const receiverCountry = watch("receiver.receiver_country");
  const receiverState = watch("receiver.receiver_state");
  const receiverCity = watch("receiver.receiver_city");
  const receiverZip = watch("receiver.receiver_zip");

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
            party="sender"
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
              setValue("sender.sender_state", "");
              setValue("sender.sender_state_name", "");
              setValue("sender.sender_city", "");
            }}
            onStateChange={() => setValue("sender.sender_city", "")}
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
            party="receiver"
            control={control}
            register={register}
            setValue={setValue}
            errors={errors}
            countryValue={receiverCountry}
            stateValue={receiverState}
            onCountryChange={() => {
              setValue("receiver.receiver_state", "");
              setValue("receiver.receiver_state_name", "");
              setValue("receiver.receiver_city", "");
            }}
            onStateChange={() => setValue("receiver.receiver_city", "")}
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

      {/* A 422 is spelled out under each field; its texts with no field
          here, and any other failure, are said once, here. */}
      {unplaced.length > 0 ? (
        <div role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <p className="font-medium">Please check the details below.</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {unplaced.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {error && !isApiError(error) && error instanceof Error ? (
        <p
          role="alert"
          className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error.message}
        </p>
      ) : null}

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
