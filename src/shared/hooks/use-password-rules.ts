"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { fetchPasswordPolicy } from "@/shared/api/services/password-policy.service";
import { DEFAULT_PASSWORD_RULES, buildPasswordRules, type PasswordRule } from "@/shared/lib/password-rules";

/** The live rules from `GET /password-policy`, shared by every screen through the query cache. */
export function usePasswordRules(): PasswordRule[] {
  const { data } = useQuery({
    queryKey: ["password-policy"],
    queryFn: () => fetchPasswordPolicy().catch(() => null),
    // The backend can change the policy at any time: re-read it every 10
    // minutes and when the tab regains focus, not only once per page load.
    staleTime: 10 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
  return useMemo(() => (data ? buildPasswordRules(data) : DEFAULT_PASSWORD_RULES), [data]);
}
