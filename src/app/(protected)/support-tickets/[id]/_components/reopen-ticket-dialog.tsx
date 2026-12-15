"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";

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

import { reopenRefusalReason, useReopenSupportTicket } from "../../_hooks/use-reopen-support-ticket";
import { REOPEN_DAYS } from "../../types";

/** "Reopen ticket": says what is still wrong, then back to first-line support. */
export function ReopenTicketDialog({
  open,
  onOpenChange,
  ticketId,
  ticketNo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticketId: number | string;
  ticketNo: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Reopen this ticket?</DialogTitle>
          <DialogDescription>
            {ticketNo} goes back to the support team with your message. A ticket can be reopened
            within {REOPEN_DAYS} days of being resolved.
          </DialogDescription>
        </DialogHeader>
        {open ? <ReopenForm ticketId={ticketId} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ReopenForm({ ticketId, onDone }: { ticketId: number | string; onDone: () => void }) {
  const reopen = useReopenSupportTicket();
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (reopen.isPending) return;
    const text = message.trim();
    if (!text) {
      setError("Tell support what is still wrong.");
      return;
    }
    setError(null);
    try {
      await reopen.mutateAsync({ id: ticketId, message: text });
      onDone();
    } catch (failure) {
      setError(reopenRefusalReason(failure) ?? "This ticket could not be reopened.");
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="reopen-message">
          What is still wrong?<span className="text-destructive" aria-hidden> *</span>
        </Label>
        <Textarea
          id="reopen-message"
          rows={4}
          value={message}
          disabled={reopen.isPending}
          aria-invalid={Boolean(error)}
          placeholder="The parcel has still not arrived"
          onChange={(event) => setMessage(event.target.value)}
        />
        {error ? (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={reopen.isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={reopen.isPending}>
          {reopen.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Reopen ticket
        </Button>
      </DialogFooter>
    </form>
  );
}
