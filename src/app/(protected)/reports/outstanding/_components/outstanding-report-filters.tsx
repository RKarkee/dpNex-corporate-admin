"use client";

import * as React from "react";
import { Search } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

export interface OutstandingReportDateRange {
  from: string;
  to: string;
}

/**
 * Only the date range is exposed — `group_by` was `null` in the confirmed
 * response and `accounts` came back empty regardless, so there is nothing
 * confirmed yet to drive with a grouping control.
 *
 * Applied on submit, not on every keystroke, for the same reason as every
 * other report's date range: each change is a real network request.
 */
export function OutstandingReportFilters({
  value,
  onApply,
  applying,
}: {
  value: OutstandingReportDateRange;
  onApply: (value: OutstandingReportDateRange) => void;
  applying: boolean;
}) {
  const [draft, setDraft] = React.useState(value);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    onApply(draft);
  }

  return (
    <Card className="mb-5">
      <CardContent className="py-5">
        <form noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-3"
        >
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="outstanding-report-from">From</Label>
            <Input
              id="outstanding-report-from"
              type="date"
              value={draft.from}
              max={draft.to}
              onChange={(event) => setDraft((prev) => ({ ...prev, from: event.target.value }))}
              required
            />
          </div>

          <div className="flex-1 space-y-1.5">
            <Label htmlFor="outstanding-report-to">To</Label>
            <Input
              id="outstanding-report-to"
              type="date"
              value={draft.to}
              min={draft.from}
              onChange={(event) => setDraft((prev) => ({ ...prev, to: event.target.value }))}
              required
            />
          </div>

          <Button type="submit" disabled={applying}>
            <Search className="size-4" />
            Apply
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
