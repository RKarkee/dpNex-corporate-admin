"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, PencilLine, Send, TriangleAlert } from "lucide-react";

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
import { formatDateTime } from "@/shared/lib/dates";

import { useConsignmentPermissions } from "../../../../_hooks/use-consignment-permissions";
import { useRequestLogs, useResubmitRequest } from "../../../../_hooks/use-resubmit-request";
import type { RequestLogEntry } from "../../../../services/consignment-request.service";
import type { ConsignmentRequestDetail } from "../../../../types";

/**
 * Sent back for changes (QA FE-107). Postman: "Modification required"
 * (by DPNEX) goes back to internal review; "modification required by
 * corporate" goes back to the company approver.
 */
const SENT_BACK: Record<string, string> = {
  MODIFICATION_REQUIRED: "DPNEX",
  MODIFICATION_REQUIRED_BY_CORPORATE: "your company's approver",
};

const MIN = 3;
const MAX = 500;

function personName(value: RequestLogEntry["performed_by"]): string | null {
  if (!value) return null;
  if (typeof value === "string") return value.trim() || null;
  return value.name?.trim() || null;
}

/**
 * The reason is the remark on the newest history entry that mentions the
 * modification (a status change to it). Falls back to the newest status
 * change with a remark. The log does not name the status in a documented
 * field, so this is a best match and the page says where it came from.
 */
function findReason(logs: RequestLogEntry[], status: string) {
  const withRemarks = logs
    .filter((log) => log.remarks?.trim())
    .sort((a, b) => String(b.performed_at ?? "").localeCompare(String(a.performed_at ?? "")));
  const mentions = (log: RequestLogEntry) =>
    /MODIF/i.test(`${log.event ?? ""} ${log.event_code ?? ""} ${JSON.stringify(log.meta ?? "")}`) ||
    JSON.stringify(log.meta ?? "").includes(status);
  return (
    withRemarks.find(mentions) ??
    withRemarks.find((log) => /STATUS/i.test(String(log.event_code ?? ""))) ??
    null
  );
}

export function SentBackBanner({ request }: { request: ConsignmentRequestDetail }) {
  const status = String(request.status ?? "").toUpperCase();
  const by = SENT_BACK[status];
  const { canUpdate } = useConsignmentPermissions();
  const logs = useRequestLogs(request.id, Boolean(by));
  const [open, setOpen] = React.useState(false);

  if (!by) return null;
  const reason = logs.data ? findReason(logs.data, status) : null;

  return (
    <div
      role="status"
      className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-3">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div className="min-w-0 space-y-1">
            <p className="font-semibold">Sent back for changes by {by}</p>
            {logs.isPending ? (
              <p className="text-sm opacity-80">Loading the reason…</p>
            ) : reason ? (
              <>
                <p className="whitespace-pre-line text-sm">{reason.remarks}</p>
                <p className="text-xs opacity-80">
                  {[personName(reason.performed_by), formatDateTime(reason.performed_at)]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </>
            ) : (
              <p className="text-sm opacity-80">
                No reason was recorded. Check the history or contact support.
              </p>
            )}
            <p className="text-sm">
              Make the changes, then resubmit with a note saying what you changed.
            </p>
          </div>
        </div>

        {canUpdate ? (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Button asChild size="sm" variant="outline" className="bg-white">
              <Link href={`/consignments/request/${request.id}/edit`}>
                <PencilLine className="size-4" aria-hidden />
                Edit request
              </Link>
            </Button>
            <Button size="sm" onClick={() => setOpen(true)}>
              <Send className="size-4" aria-hidden />
              Resubmit
            </Button>
          </div>
        ) : null}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Resubmit this request?</DialogTitle>
            <DialogDescription>
              {request.request_tracking_id || `#${request.id}`} goes back to {by} for review.
            </DialogDescription>
          </DialogHeader>
          {open ? <ResubmitForm requestId={request.id} onDone={() => setOpen(false)} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ResubmitForm({ requestId, onDone }: { requestId: number; onDone: () => void }) {
  const resubmit = useResubmitRequest();
  const [comments, setComments] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const length = comments.trim().length;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (resubmit.isPending) return;
    const text = comments.trim();
    if (text.length < MIN) return setError(`Say what you changed (at least ${MIN} characters).`);
    if (text.length > MAX) return setError(`Keep it to ${MAX} characters or fewer.`);
    setError(null);
    try {
      await resubmit.mutateAsync({ id: requestId, comments: text });
      onDone();
    } catch (failure) {
      setError(
        failure instanceof ApiError
          ? (failure.fieldError("comments") ??
              Object.values(failure.fieldErrors ?? {})[0]?.[0] ??
              failure.message)
          : "The request could not be resubmitted.",
      );
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="resubmit-comments">
          What did you change?<span className="text-destructive" aria-hidden> *</span>
        </Label>
        <Textarea
          id="resubmit-comments"
          rows={4}
          maxLength={MAX}
          value={comments}
          disabled={resubmit.isPending}
          aria-invalid={Boolean(error)}
          placeholder="Corrected the receiver's phone number and box weight"
          onChange={(event) => setComments(event.target.value)}
        />
        {error ? (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            {length}/{MAX}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={resubmit.isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={resubmit.isPending}>
          {resubmit.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Resubmit
        </Button>
      </DialogFooter>
    </form>
  );
}
