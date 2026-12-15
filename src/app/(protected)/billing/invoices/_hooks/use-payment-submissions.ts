"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { isApiError } from "@/shared/api/errors";
import { toast } from "@/shared/components/toast";

import {
  cancelPaymentSubmission,
  listPaymentSubmissions,
  reportPayment,
  type ReportPaymentInput,
} from "../services/payment-submission.service";

const key = (invoiceId: number | string) => ["billing-invoices", "payment-submissions", invoiceId] as const;

export function usePaymentSubmissions(invoiceId: number | string | undefined) {
  return useQuery({
    queryKey: key(invoiceId ?? 0),
    queryFn: ({ signal }) => listPaymentSubmissions(invoiceId!, signal),
    enabled: invoiceId !== undefined && invoiceId !== "",
  });
}

/** Refetches the bill too: a pending report lowers what can still be reported. */
export function useReportPayment(invoiceId: number | string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ReportPaymentInput) => reportPayment(invoiceId, input),
    onSuccess: async (result) => {
      toast.success(result.message?.trim() || "Payment submitted for confirmation");
      await queryClient.invalidateQueries({ queryKey: ["billing-invoices"] });
    },
    onError: (error) => {
      // Field errors are shown in the dialog.
      if (isApiError(error) && error.isValidationError) return;
      toast.error(error);
    },
  });
}

export function useCancelPaymentSubmission(invoiceId: number | string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => cancelPaymentSubmission(id),
    onSuccess: async (result) => {
      toast.success(result.message?.trim() || "Payment submission withdrawn");
      await queryClient.invalidateQueries({ queryKey: key(invoiceId) });
    },
  });
}
