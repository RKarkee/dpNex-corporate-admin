"use client";

import * as React from "react";
import { Loader2, MessageSquare, Send } from "lucide-react";

import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Textarea } from "@/shared/components/ui/textarea";
import { useMounted } from "@/shared/hooks/use-mounted";
import { formatDateTime } from "@/shared/lib/dates";

import { useReplyToTicket } from "../../_hooks/use-reply-to-ticket";
import {
  relativeAge,
  replyAuthor,
  replyBody,
  threadReplies,
} from "../../lib/ticket-replies";
import {
  acceptsReplies,
  type SupportTicket,
  type SupportTicketReply,
} from "../../types";

/** The API's own limit for a reply. */
const MESSAGE_MAX = 5000;

/**
 * The conversation on a ticket, and the box for adding to it.
 *
 * A corporate user writes to DPNEX support; there is no staff-only note on this
 * side (FE-104). The API ignores `is_internal` from a corporate caller and
 * stores the text as a normal reply, so offering an "Internal note" made users
 * believe a message was private when DPNEX could read it. Nothing is
 * optimistic: the thread refetches after every send.
 */
export function TicketThread({ ticket }: { ticket: SupportTicket }) {
  const replies = threadReplies(ticket.replies);
  const canReply = acceptsReplies(ticket);

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
          <MessageSquare aria-hidden className="size-4" />
          Conversation
          {replies.length > 0 ? (
            <Badge variant="secondary">{replies.length}</Badge>
          ) : null}
        </h2>

        {replies.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No replies yet. Write to DPNEX support below; their answer appears
            here.
          </p>
        ) : (
          <ol className="space-y-3">
            {replies.map((reply, index) => (
              <ReplyItem key={reply.id ?? index} reply={reply} />
            ))}
          </ol>
        )}

        {canReply ? (
          <ReplyComposer ticketId={ticket.id} />
        ) : (
          <p className="rounded-lg border border-border bg-secondary/50 p-3 text-sm text-muted-foreground">
            This ticket is closed, so it takes no more replies. If the problem
            is not solved, use Reopen ticket above (within 7 days of it being
            resolved), or raise a new one.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function ReplyItem({ reply }: { reply: SupportTicketReply }) {
  /*
   * "3h ago" depends on the current time, so it is rendered only after mount —
   * the server and the browser would compute different strings and React would
   * throw the subtree away. The absolute timestamp is there either way.
   */
  const mounted = useMounted();
  const age = mounted ? relativeAge(reply.created_at) : "";

  return (
    <li className="rounded-lg border border-border bg-card p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-foreground">
          {replyAuthor(reply)}
        </span>

        <span className="ml-auto text-xs text-muted-foreground">
          {formatDateTime(reply.created_at)}
          {age ? ` · ${age}` : ""}
        </span>
      </div>

      {/* The line breaks someone typed carry meaning. */}
      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-foreground">
        {replyBody(reply) || "—"}
      </p>
    </li>
  );
}

/**
 * Reply composer: one box, one audience (DPNEX support), payload `{ message }`.
 */
function ReplyComposer({ ticketId }: { ticketId: number | string }) {
  const [message, setMessage] = React.useState("");
  const reply = useReplyToTicket(ticketId);

  const trimmed = message.trim();
  const canSend = trimmed.length > 0 && !reply.isPending;

  const send = async () => {
    if (!canSend) return;

    try {
      await reply.mutateAsync({ message: trimmed });
      setMessage("");
    } catch {
      // Toasted by the hook. The text stays where it is — retyping a
      // paragraph because a request timed out is the worst outcome here.
    }
  };

  /** Ctrl/Cmd+Enter sends, the convention for a box inside a page. */
  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void send();
    }
  };

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      <label htmlFor="ticket-reply" className="text-sm font-medium text-foreground">
        Reply to DPNEX support
      </label>

      <Textarea
        id="ticket-reply"
        rows={3}
        value={message}
        maxLength={MESSAGE_MAX}
        onChange={(event) => setMessage(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Add to this ticket…"
        disabled={reply.isPending}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {/* The counter only appears once it could plausibly matter. */}
          {message.length > MESSAGE_MAX - 500
            ? `${message.length} / ${MESSAGE_MAX}`
            : "A posted reply cannot be edited or deleted. Ctrl+Enter sends."}
        </p>

        <Button type="button" size="sm" onClick={() => void send()} disabled={!canSend}>
          {reply.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          Send reply
        </Button>
      </div>
    </div>
  );
}
