"use client";

import { useMutation } from "@tanstack/react-query";

import { isApiError } from "@/shared/api/errors";
import { toast } from "@/shared/components/toast";

import { downloadConsignmentProforma } from "../services/consignment-billing.service";
import { downloadBlob, safeFileName } from "../_lib/download-file";

/** Fetches the shipment's proforma bill and saves it (QA FE-154). */
export function useDownloadConsignmentProforma(consignmentId: number | string) {
  return useMutation({
    mutationFn: async () => {
      const blob = await downloadConsignmentProforma(consignmentId);
      downloadBlob(blob, safeFileName(`proforma-${consignmentId}`, "pdf"));
    },
    onError: (error) => {
      if (isApiError(error)) {
        toast.error({ title: "Could not download the proforma", message: error.message });
        return;
      }
      toast.error(error);
    },
  });
}
