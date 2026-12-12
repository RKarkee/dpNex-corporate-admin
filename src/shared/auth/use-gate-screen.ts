"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { logout } from "@/shared/api/services/auth.service";

import { useAuthStore, type SessionGate } from "./auth-store";
import { useAuthHydrated } from "./use-auth-hydrated";

/**
 * For the bare screens that clear a session gate (`/email-verification`,
 * `/change-password`). They sit outside `AuthGuard`'s shell, so they guard
 * themselves:
 *   - no session → sign in first, then come back here (`?next=`);
 *   - the other gate is the one open → go there;
 *   - no gate at all → the app (`leaveTo`), unless `stayWithoutGate`.
 */
export function useGateScreen(
  screen: SessionGate,
  options: { stayWithoutGate?: boolean; wait?: boolean } = {},
) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hydrated = useAuthHydrated();
  const hasToken = useAuthStore((state) => Boolean(state.token));
  const gate = useAuthStore((state) => state.gate);
  // `wait`: the screen is still reading its own address (e.g. `?url=`).
  const { stayWithoutGate = false, wait = false } = options;

  React.useEffect(() => {
    if (!hydrated || wait) return;
    if (!hasToken) {
      const { pathname, search } = window.location;
      router.replace(`/login?next=${encodeURIComponent(pathname + search)}`);
      return;
    }
    if (gate && gate !== screen) {
      router.replace(gate === "verify-email" ? "/email-verification" : "/change-password");
      return;
    }
    if (!gate && !stayWithoutGate) router.replace("/dashboard");
  }, [hydrated, wait, hasToken, gate, screen, stayWithoutGate, router]);

  const signOut = React.useCallback(() => {
    logout();
    queryClient.clear();
    router.replace("/login");
  }, [queryClient, router]);

  return {
    ready: !wait && hydrated && hasToken && (gate === screen || (!gate && stayWithoutGate)),
    signOut,
  };
}
