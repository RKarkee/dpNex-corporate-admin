"use client";

import * as React from "react";
import { UserPen } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { useCountryOptions } from "@/shared/hooks/use-location-options";

import { useConsignmentRequest } from "../../../../_hooks/use-consignment-request";
import type {
  AssignmentHistoryEntry,
  ConsignmentEventEntry,
} from "../../../../types";
import { DetailActions } from "../actions/detail-actions";
import { SentBackBanner } from "./sent-back-banner";
import { ActivityLog } from "@/shared/components/activity-log";
import { useConsignmentPermissions } from "../../../../_hooks/use-consignment-permissions";
import { UpdatePartyDialog } from "../actions/update-party-dialog";
import {
  AssignmentHistorySection,
  CustomerSection,
  EventsSection,
  LabelHistorySection,
  LabelOptionsSection,
  PartySection,
  PickupSection,
  RoutingSection,
  StatusSection,
  ValueSection,
} from ".";

/**
 * The Overview tab — everything the detail page used to show, in order.
 *
 * Reads the record with `useConsignmentRequest`, the same call the shell makes.
 * That is a cache hit, not a second request: the shell only mounts a tab once
 * the record has loaded, so by the time this runs the data is already there.
 * Reading from the hook rather than taking it as a prop is what lets each tab
 * be an independent route rather than something the layout has to thread props
 * into.
 *
 * The country list is fetched once here and passed to both parties — it is the
 * same list for each, and two mounts of the hook would be two subscribers to
 * one cache entry for no reason.
 */
export function OverviewTab({ id }: { id: number }) {
  const { canGenerateLabel, canPrintLabel } = useConsignmentPermissions();
  const { data } = useConsignmentRequest(id);
  const { options: countryOptions } = useCountryOptions();
  const [editingParty, setEditingParty] = React.useState<"sender" | "receiver" | null>(
    null,
  );

  // The shell renders the loading and error states and only mounts a tab once
  // there is a record; this guard is for the render between the two.
  if (!data) return null;

  const { request, boxes } = data;

  const sender = (request.sender ?? {}) as Record<string, string | undefined>;
  const receiver = (request.receiver ?? {}) as Record<string, string | undefined>;

  // Record-level gates only — no user permission is published for these.
  const canUpdateSender = request.can_update_sender === true;
  const canUpdateReceiver = request.can_update_receiver === true;

  const partyAction = (party: "sender" | "receiver", label: string) => (
    <Button size="sm" variant="outline" onClick={() => setEditingParty(party)}>
      <UserPen className="size-4" aria-hidden />
      {label}
    </Button>
  );

  return (
    <div className="space-y-6">
      {/* QA FE-107: sent back for changes → reason + Resubmit, at the top. */}
      <SentBackBanner request={request} />

      {/* The workflow actions — room for more buttons as they arrive. */}
      <DetailActions request={request} />

      {/* Labels near the top: produce / download here, every version just below. */}
      {canGenerateLabel || canPrintLabel ? <LabelOptionsSection request={request} /> : null}
    

      <StatusSection request={request} />
      <CustomerSection request={request} />
      <RoutingSection request={request} boxCount={boxes.length} />

      <PartySection
        title="Sender"
        prefix="sender"
        party={sender}
        countryOptions={countryOptions}
        action={canUpdateSender ? partyAction("sender", "Update sender") : undefined}
      />
      <PartySection
        title="Receiver"
        prefix="receiver"
        party={receiver}
        countryOptions={countryOptions}
        action={canUpdateReceiver ? partyAction("receiver", "Update receiver") : undefined}
      />

      {/* Boxes and items now live in their own tab. `RoutingSection` above
          still reports the count, which is the part that belongs on a summary;
          managing them is a task, and a task deserves its own route. */}

      <PickupSection request={request} />
      <ValueSection request={request} />
      <LabelHistorySection request={request} />

      {/* Read-only workflow logs, shown only when the response carries them. */}
      {Array.isArray(request.assignment_histories) ? (
        <AssignmentHistorySection
          histories={request.assignment_histories as AssignmentHistoryEntry[]}
          currentAssignmentId={request.current_assignment?.id}
        />
      ) : null}
      {Array.isArray(request.events) ? (
        <EventsSection events={request.events as ConsignmentEventEntry[]} />
      ) : null}

      {/* Full history (GET …/logs): every status change and its note. */}
      <ActivityLog path={`/corporate/consignmentrequests/${request.id}`} title="History" />

      {editingParty ? (
        <UpdatePartyDialog
          requestId={request.id}
          party={editingParty}
          detail={data}
          open
          onOpenChange={(open) => !open && setEditingParty(null)}
        />
      ) : null}
    </div>
  );
}
