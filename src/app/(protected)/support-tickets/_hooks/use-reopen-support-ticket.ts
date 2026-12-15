"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { isApiError } from "@/shared/api/errors";
import { toast } from "@/shared/components/toast";

import { reopenRefusalReason, reopenSupportTicket } from "../services/support-ticket.service";
import { supportTicketKeys } from "./query-keys";

/**
 * Reopens a resolved or closed ticket (QA FE-118). A 422 is shown in the
 * dialog, so it is re-thrown without a toast.
 */
export function useReopenSupportTicket() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, message }: { id: number | string; message: string }) =>
      reopenSupportTicket(id, message),

    onSuccess: async (result) => {
      toast.success(result.message?.trim() || "Ticket reopened");
      await queryClient.invalidateQueries({ queryKey: supportTicketKeys.all });
    },

    onError: (error) => {
      if (isApiError(error) && (error.isValidationError || error.status === 403)) return;
      toast.error(error);
    },
  });
}

export { reopenRefusalReason };
