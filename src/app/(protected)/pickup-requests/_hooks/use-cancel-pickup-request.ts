"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { isApiError } from "@/shared/api/errors";
import { toast } from "@/shared/components/toast";

import { cancelPickupRequest } from "../services/pickup-request.service";
import { pickupRequestKeys } from "./query-keys";

/** Cancels a pickup; a refusal (422/403) is shown in the dialog instead of a toast. */
export function useCancelPickupRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: number | string; reason: string }) =>
      cancelPickupRequest(id, reason),

    onSuccess: async (result) => {
      toast.success(result.message?.trim() || "Pickup request cancelled");
      await queryClient.invalidateQueries({ queryKey: pickupRequestKeys.all });
    },

    onError: (error) => {
      if (isApiError(error) && (error.isValidationError || error.status === 403)) return;
      toast.error(error);
    },
  });
}
