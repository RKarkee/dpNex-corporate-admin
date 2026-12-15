"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";

import { ApiError } from "@/shared/api/errors";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";

import { useCancelPickupRequest } from "../../_hooks/use-cancel-pickup-request";

const MAX = 500;

function refusal(error: unknown): string {
  if (error instanceof ApiError) {
    return error.fieldError("reason") ?? Object.values(error.fieldErrors ?? {})[0]?.[0] ?? error.message;
  }
  return "This pickup could not be cancelled.";
}

/** Cancel a pickup: a reason is required and kept on the audit trail. */
export function CancelPickupDialog({
  open,
  onOpenChange,
  pickupId,
  pickupNo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pickupId: number | string;
  pickupNo: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Cancel this pickup?</DialogTitle>
          <DialogDescription>
            {pickupNo} will be cancelled and its shipments released. This is only possible
            before the driver is on the way.
          </DialogDescription>
        </DialogHeader>
        {open ? <CancelForm pickupId={pickupId} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function CancelForm({ pickupId, onDone }: { pickupId: number | string; onDone: () => void }) {
  const cancel = useCancelPickupRequest();
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (cancel.isPending) return;
    const text = reason.trim();
    if (!text) return setError("Give a reason for cancelling.");
    if (text.length > MAX) return setError(`Keep the reason to ${MAX} characters or fewer.`);
    setError(null);
    try {
      await cancel.mutateAsync({ id: pickupId, reason: text });
      onDone();
    } catch (failure) {
      setError(refusal(failure));
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="cancel-pickup-reason">
          Reason<span className="text-destructive" aria-hidden> *</span>
        </Label>
        <Textarea
          id="cancel-pickup-reason"
          rows={3}
          maxLength={MAX}
          value={reason}
          disabled={cancel.isPending}
          aria-invalid={Boolean(error)}
          placeholder="Goods not ready today"
          onChange={(event) => setReason(event.target.value)}
        />
        {error ? (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            {reason.trim().length}/{MAX}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={cancel.isPending}>
          Keep pickup
        </Button>
        <Button type="submit" variant="destructive" disabled={cancel.isPending}>
          {cancel.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Cancel pickup
        </Button>
      </DialogFooter>
    </form>
  );
}
