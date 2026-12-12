"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { fetchPasswordPolicy } from "@/shared/api/services/password-policy.service";
import { DEFAULT_PASSWORD_RULES, buildPasswordRules, type PasswordRule } from "@/shared/lib/password-rules";

/** The live rules, read once and shared by every screen through the query cache. */
export function usePasswordRules(): PasswordRule[] {
  const { data } = useQuery({
    queryKey: ["password-policy"],
    queryFn: () => fetchPasswordPolicy().catch(() => null),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 1,
  });
  return useMemo(() => (data ? buildPasswordRules(data) : DEFAULT_PASSWORD_RULES), [data]);
}
