"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { isApiError } from "@/shared/api/errors";
import { toast } from "@/shared/components/toast";

import {
  fetchRequestLogs,
  resubmitConsignmentRequest,
} from "../services/consignment-request.service";
import { consignmentRequestKeys } from "./query-keys";

/** A request's history, for the sent-back reason. */
export function useRequestLogs(id: number | string, enabled: boolean) {
  return useQuery({
    queryKey: [...consignmentRequestKeys.all, "logs", id] as const,
    queryFn: ({ signal }) => fetchRequestLogs(id, signal),
    enabled,
  });
}

/** Resubmits a sent-back request; a 422 is shown in the dialog. */
export function useResubmitRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, comments }: { id: number | string; comments: string }) =>
      resubmitConsignmentRequest(id, comments),
    onSuccess: async (result) => {
      toast.success(result.message?.trim() || "Request resubmitted");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: consignmentRequestKeys.all }),
        queryClient.invalidateQueries({ queryKey: ["activity-log"] }),
      ]);
    },
    onError: (error) => {
      if (isApiError(error) && (error.isValidationError || error.status === 403)) return;
      toast.error(error);
    },
  });
}
