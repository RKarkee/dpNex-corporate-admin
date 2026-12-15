"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { Loader2, RefreshCw } from "lucide-react";

import { AsyncCombobox } from "@/shared/components/ui/async-combobox";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { Textarea } from "@/shared/components/ui/textarea";

import {
  requiresForwarder,
} from "./status-rules";
import { useUpdateConsignmentStatus } from "../_hooks/use-consignment-actions";
import type { NextStatusOption, UpdateStatusPayload } from "../types";
import { FieldShell } from "./field-shell";
import { forwarderFetcher } from "./lookup-fetchers";
import { reportApiError } from "./report-api-error";

/**
 * Update Status — `POST …/updatestatus`.
 *
 * Moves the consignment's own status. It never records a location: the API
 * refuses location writes from corporate users (QA FE-105), so
 * `have_new_location` is always `"N"` and no place fields are sent.
 *
 * Used from the list's Action column and from the detail page, which is why it
 * lives at the module root rather than inside a tab.
 */

interface FormValues {
  status: string;
  comments: string;
  forwarder_code: string;
  new_tracking_no: string;
  // Documented on the API but not collected yet — uncomment together with the
  // payload lines in `onSubmit` and the fieldset in the JSX below.
  // type: "" | "CONSIGNMENT" | "REQUEST";
  // tracking_no: string;
}

const EMPTY: FormValues = {
  status: "",
  comments: "",
  forwarder_code: "",
  new_tracking_no: "",
  // type: "",
  // tracking_no: "",
};

/** The fields on screen for a submission — what a 422 may land on. */
function visibleFields(form: FormValues): (keyof FormValues)[] {
  const fields: (keyof FormValues)[] = ["status", "comments"];
  if (requiresForwarder(form.status)) fields.push("forwarder_code", "new_tracking_no");
  return fields;
}

/** Rejecting or sending back needs a reason the other side can act on (QA FE-106). */
const REASON_STATUSES = /^(REJECTED|MODIFICATION_REQUIRED|ADDRESS_MODIFICATION_REQUIRED)(_BY_CORPORATE)?$/;
function requiresReason(status: string): boolean {
  return REASON_STATUSES.test(status.trim().toUpperCase());
}

export function UpdateStatusDialog({
  consignmentId,
  statuses,
  open,
  onOpenChange,
}: {
  consignmentId: number;
  /** `next_statuses` from the record — the only statuses offered. */
  statuses: NextStatusOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="size-5 text-primary" aria-hidden />
            Update status
          </DialogTitle>
          <DialogDescription>
            Move this consignment to its next status.
          </DialogDescription>
        </DialogHeader>

        {/* Mounted only while open, so every opening starts from a blank form. */}
        {open ? (
          <UpdateStatusForm
            consignmentId={consignmentId}
            statuses={statuses}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function UpdateStatusForm({
  consignmentId,
  statuses,
  onDone,
}: {
  consignmentId: number;
  statuses: NextStatusOption[];
  onDone: () => void;
}) {
  const updateStatus = useUpdateConsignmentStatus(consignmentId);

  const { control, register, setValue, getValues, clearErrors, formState, setError } =
    useForm<FormValues>({ defaultValues: EMPTY });

  const values = useWatch({ control }) as FormValues;
  const needsForwarder = requiresForwarder(values.status ?? "");
  const needsReason = requiresReason(values.status ?? "");
  const [forwarderLabel, setForwarderLabel] = React.useState("");

  function validate(form: FormValues): boolean {
    let ok = true;
    const fail = (field: keyof FormValues, message: string) => {
      setError(field, { message });
      ok = false;
    };

    if (!form.status) fail("status", "Status is required");

    // QA FE-106: rejecting or sending back must say why.
    if (requiresReason(form.status) && form.comments.trim().length < 3) {
      fail("comments", "Give the reason (at least 3 characters)");
    }

    if (requiresForwarder(form.status)) {
      if (!form.forwarder_code) fail("forwarder_code", "Forwarder is required");
      if (form.forwarder_code && !form.new_tracking_no.trim()) {
        fail("new_tracking_no", "The forwarder's tracking number is required");
      }
    }

    // if (form.tracking_no.trim() && !form.type) fail("type", "Pick which record this number belongs to");
    // if (form.type && !form.tracking_no.trim()) fail("tracking_no", "Tracking number is required");

    return ok;
  }

  /**
   * Submit without `handleSubmit`, as the location form does: every message
   * here is set by hand, and `handleSubmit` refuses to run while any are
   * present — so after one failed attempt the button would go dead.
   */
  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (updateStatus.isPending) return;

    clearErrors();
    const form = getValues();
    if (!validate(form)) return;

    const input: UpdateStatusPayload = {
      status: form.status,
      // Required by the API; always "N" — corporate users record no location.
      have_new_location: "N",
      comments: form.comments,
      forwarder_code: form.forwarder_code,
      new_tracking_no: form.new_tracking_no,
      // type: form.type || undefined,
      // tracking_no: form.tracking_no,
    };

    updateStatus.mutate(input, {
      onSuccess: onDone,
      onError: (error) =>
        reportApiError(
          error,
          visibleFields(form),
          (field, message) => setError(field, { message }),
          "Could not update status",
        ),
    });
  }

  const errors = formState.errors;
  const busy = updateStatus.isPending;

  return (
    <form noValidate onSubmit={handleFormSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <FieldShell
          label="Status"
          required
          error={errors.status?.message}
          className="sm:col-span-2"
        >
          {({ id }) => (
            <NativeSelect
              id={id}
              placeholder="Select a status"
              disabled={busy || statuses.length === 0}
              options={statuses}
              aria-invalid={Boolean(errors.status)}
              {...register("status")}
            />
          )}
        </FieldShell>

        {statuses.length === 0 ? (
          <p className="-mt-2 text-xs text-muted-foreground sm:col-span-2">
            This consignment currently allows no status changes.
          </p>
        ) : null}

        {/* Only for the status that needs an onward carrier. */}
        {needsForwarder ? (
          <>
            <FieldShell label="Forwarder" required error={errors.forwarder_code?.message}>
              {() => (
                <AsyncCombobox
                  value={values.forwarder_code ?? ""}
                  selectedLabel={forwarderLabel || undefined}
                  onChange={(option) => {
                    setValue("forwarder_code", option.value);
                    setForwarderLabel(option.label);
                  }}
                  fetchPage={forwarderFetcher}
                  placeholder="Select a forwarder"
                  searchPlaceholder="Search forwarders…"
                  allowCustomValue={false}
                  disabled={busy}
                  aria-invalid={Boolean(errors.forwarder_code)}
                />
              )}
            </FieldShell>

            <FieldShell
              label="Forwarder tracking no."
              required
              error={errors.new_tracking_no?.message}
              hint="The carrier's own number, not the HAWB"
            >
              {({ id }) => (
                <Input
                  id={id}
                  disabled={busy}
                  placeholder="ARX-99887766"
                  aria-invalid={Boolean(errors.new_tracking_no)}
                  {...register("new_tracking_no")}
                />
              )}
            </FieldShell>
          </>
        ) : null}
      </div>

      {/* Tracking reference — documented, not collected yet. Uncomment together
          with `type`/`tracking_no` in FormValues, EMPTY, validate and onSubmit.
      <div className="grid gap-5 sm:grid-cols-2">
        <FieldShell label="Record type" error={errors.type?.message}>
          {({ id }) => (
            <NativeSelect
              id={id}
              placeholder="Select type"
              options={[
                { value: "CONSIGNMENT", label: "Consignment" },
                { value: "REQUEST", label: "Request" },
              ]}
              {...register("type")}
            />
          )}
        </FieldShell>
        <FieldShell label="Tracking number" error={errors.tracking_no?.message}>
          {({ id }) => <Input id={id} {...register("tracking_no")} />}
        </FieldShell>
      </div>
      */}

      <FieldShell
        label={needsReason ? "Reason" : "Comments"}
        required={needsReason}
        error={errors.comments?.message}
      >
        {({ id }) => (
          <Textarea
            id={id}
            rows={3}
            disabled={busy}
            maxLength={255}
            placeholder={
              needsReason
                ? "What must change, or why it is rejected"
                : "Package arrived in good condition"
            }
            {...register("comments")}
          />
        )}
      </FieldShell>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy || statuses.length === 0}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Update status
        </Button>
      </DialogFooter>
    </form>
  );
}
