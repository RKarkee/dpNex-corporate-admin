"use client";

import * as React from "react";

import { can, canAny } from "@/shared/auth/permissions";
import { useOptionalSession } from "@/shared/auth/session-context";

import { COMPANY_DECISION_PERMISSIONS } from "../permissions";

/** Any other status move needs the edit grant. */
const EDIT_PERMISSIONS = ["edit_consignment", "edit_any_consignment"];
import type { NextStatusOption } from "../types";

/**
 * Keeps only the `next_statuses` this user may choose: a company decision
 * (approve / reject / send back) needs its own permission; any other move
 * needs edit_consignment or edit_any_consignment. The API checks again.
 */
export function useAllowedNextStatuses(): (
  statuses: NextStatusOption[] | null | undefined,
) => NextStatusOption[] {
  const user = useOptionalSession();
  return React.useCallback(
    (statuses) =>
      (statuses ?? []).filter((option) => {
        const needed = COMPANY_DECISION_PERMISSIONS[String(option.value).toUpperCase()];
        return needed ? can(user, needed) : canAny(user, EDIT_PERMISSIONS);
      }),
    [user],
  );
}
