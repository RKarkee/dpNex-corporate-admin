"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";

import { metaQuery } from "@/shared/api/services/meta.service";
import { DebouncedInput } from "@/shared/components/consignment-filters/filter-atoms";
import { StatusChipRow } from "@/shared/components/consignment-filters/status-chip-row";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { FilterField, FilterGroup, TriStateSelect } from "@/shared/components/ui/filter-bar";
import { Input } from "@/shared/components/ui/input";
import { NativeSelect } from "@/shared/components/ui/native-select";

import {
  countAdvancedPickupFilters,
  countPickupFilters,
  PICKUP_PER_PAGE_OPTIONS,
  PICKUP_STATUSES,
  type PickupFilterValues,
} from "../lib/pickup-params";
import { humanize, VEHICLE_TYPES } from "../types";

/**
 * Pickup list filters (QA PICK-006), from the live API docs.
 *
 * Applied as you go: text after a short pause, everything else at once.
 * Search, shipment number, "show closed" and the status chips are always on
 * screen; vehicle, driver, dates, weight, boxes and rows per page are under
 * More filters.
 */
export function PickupFilters({
  value,
  onChange,
  onReset,
  perPage,
  onPerPageChange,
}: {
  value: PickupFilterValues;
  onChange: (next: PickupFilterValues) => void;
  onReset: () => void;
  perPage: number;
  onPerPageChange: (perPage: number) => void;
}) {
  const [open, setOpen] = React.useState(countAdvancedPickupFilters(value) > 0);
  const set = (patch: Partial<PickupFilterValues>) => onChange({ ...value, ...patch });

  // Labels from `/meta`; the documented keys are the fallback.
  const { data: meta } = useQuery(metaQuery);
  const statusOptions = (
    meta?.controls?.pickup_request_statuses?.values ??
    PICKUP_STATUSES.map((key) => ({ key, label: humanize(key) }))
  ).map((o) => ({ key: String(o.key), label: o.label }));
  const vehicleOptions = (
    meta?.controls?.pickup_vehicle_types?.values ??
    VEHICLE_TYPES.map((key) => ({ key, label: humanize(key) }))
  ).map((o) => ({ value: String(o.key), label: o.label }));

  const activeCount = countPickupFilters(value);
  const advancedCount = countAdvancedPickupFilters(value);
  const statusChosen = value.status.length > 0;

  return (
    <div className="space-y-3 border-b border-border p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <FilterField label="Search" className="flex-1">
          <DebouncedInput
            value={value.q}
            onCommit={(q) => set({ q })}
            placeholder="Pickup number or remarks…"
            maxLength={60}
            icon={<Search className="size-4" aria-hidden />}
          />
        </FilterField>
        <FilterField label="Shipment" className="lg:w-56">
          <DebouncedInput
            value={value.tracking_no}
            onCommit={(tracking_no) => set({ tracking_no })}
            placeholder="Tracking number…"
            maxLength={60}
          />
        </FilterField>

        <div className="flex flex-wrap items-center gap-2 lg:pb-1">
          <label
            htmlFor="pickup-include-closed"
            className="flex h-10 cursor-pointer items-center gap-2 rounded-md px-2 text-sm"
            title={statusChosen ? "Statuses are chosen below, so this has no effect" : undefined}
          >
            <Checkbox
              id="pickup-include-closed"
              checked={value.include_closed === "true"}
              disabled={statusChosen}
              onCheckedChange={(checked) => set({ include_closed: checked === true ? "true" : "" })}
            />
            Show completed and cancelled
          </label>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="gap-1.5"
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            More filters
            {advancedCount > 0 ? <Badge variant="secondary">{advancedCount}</Badge> : null}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            disabled={activeCount === 0}
            className="gap-1.5 text-muted-foreground"
          >
            <RotateCcw className="size-4" aria-hidden />
            Reset
          </Button>
        </div>
      </div>

      <StatusChipRow
        value={value.status}
        options={statusOptions}
        onChange={(status) => set({ status })}
      />

      {open ? (
        <div className="space-y-5 border-t border-border pt-4">
          <FilterGroup title="Run">
            <FilterField label="Vehicle" htmlFor="pickup-vehicle">
              <NativeSelect
                id="pickup-vehicle"
                value={value.vehicle_type}
                onChange={(e) => set({ vehicle_type: e.target.value })}
                options={[{ value: "", label: "Any vehicle" }, ...vehicleOptions]}
              />
            </FilterField>
            <FilterField label="Driver" htmlFor="pickup-driver">
              <TriStateSelect
                id="pickup-driver"
                value={value.has_driver}
                onChange={(has_driver) => set({ has_driver })}
                anyLabel="Any"
                yesLabel="Driver assigned"
                noLabel="No driver yet"
              />
            </FilterField>
            <FilterField label="Rows per page" htmlFor="pickup-per-page">
              <NativeSelect
                id="pickup-per-page"
                value={String(perPage)}
                onChange={(e) => onPerPageChange(Number(e.target.value))}
                options={PICKUP_PER_PAGE_OPTIONS.map((n) => ({ value: String(n), label: `${n} per page` }))}
              />
            </FilterField>
          </FilterGroup>

          <FilterGroup title="Dates">
            <DateField label="Pickup from" id="pickup-date-from" value={value.pickup_date_from} max={value.pickup_date_to}
              onChange={(pickup_date_from) => set({ pickup_date_from })} />
            <DateField label="Pickup to" id="pickup-date-to" value={value.pickup_date_to} min={value.pickup_date_from}
              onChange={(pickup_date_to) => set({ pickup_date_to })} />
            <DateField label="Created from" id="pickup-created-from" value={value.created_from} max={value.created_to}
              onChange={(created_from) => set({ created_from })} />
            <DateField label="Created to" id="pickup-created-to" value={value.created_to} min={value.created_from}
              onChange={(created_to) => set({ created_to })} />
          </FilterGroup>

          <FilterGroup title="Size">
            <NumberField label="Weight from (kg)" value={value.weight_min} onCommit={(weight_min) => set({ weight_min })} />
            <NumberField label="Weight to (kg)" value={value.weight_max} onCommit={(weight_max) => set({ weight_max })} />
            <NumberField label="Boxes from" value={value.boxes_min} integer onCommit={(boxes_min) => set({ boxes_min })} />
            <NumberField label="Boxes to" value={value.boxes_max} integer onCommit={(boxes_max) => set({ boxes_max })} />
          </FilterGroup>
        </div>
      ) : null}
    </div>
  );
}

function DateField({
  label,
  id,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  id: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
}) {
  return (
    <FilterField label={label} htmlFor={id}>
      <Input
        id={id}
        type="date"
        value={value}
        min={min || undefined}
        max={max || undefined}
        onChange={(e) => onChange(e.target.value)}
        className="h-10"
      />
    </FilterField>
  );
}

function NumberField({
  label,
  value,
  integer,
  onCommit,
}: {
  label: string;
  value: string;
  integer?: boolean;
  onCommit: (value: string) => void;
}) {
  return (
    <FilterField label={label}>
      <DebouncedInput
        value={value}
        onCommit={onCommit}
        placeholder="0"
        maxLength={9}
        // Digits only (and one dot for weight): the API wants a number ≥ 0.
        transform={(raw) =>
          integer ? raw.replace(/\D/g, "") : raw.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1")
        }
      />
    </FilterField>
  );
}
