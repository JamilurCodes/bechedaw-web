"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import type { auth } from "./auth";

const client = createAuthClient({
  baseURL:
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:3000",
  plugins: [jwtClient(), inferAdditionalFields<typeof auth>()],
});

export const authClient = client;
export const { signIn, signUp, signOut } = client;

/**
 * Keep Better Auth's client actions for mutations/JWT retrieval, but use the
 * app's React instance for the session hook. The adapter's generated hook
 * triggered an invalid-hook dispatcher with the installed React/Turbopack
 * combination during App Router server rendering.
 */
export function useSession() {
  const [data, setData] = useState<typeof client.$Infer.Session | null>(null);
  const [isPending, setIsPending] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const hasResolvedSession = useRef(false);

  const refetch = useCallback(async () => {
    try {
      const response = await client.getSession();
      setData(response.data ?? null);
      setError(null);
      hasResolvedSession.current = true;
      setIsPending(false);
    } catch (reason) {
      // A transport failure is not proof of logout. Keep any known session and
      // leave an initial lookup pending so the UI does not claim signed-out.
      setError(reason instanceof Error ? reason : new Error("Could not load your session."));
      if (hasResolvedSession.current) setIsPending(false);
    }
  }, []);

  useEffect(() => {
    const initialTimer = window.setTimeout(() => void refetch(), 0);
    const onAuthChange = () => void refetch();
    const onVisible = () => {
      if (document.visibilityState === "visible") void refetch();
    };
    window.addEventListener("bechedaw:auth-changed", onAuthChange);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(initialTimer);
      window.removeEventListener("bechedaw:auth-changed", onAuthChange);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refetch]);

  return { data, isPending, error, refetch };
}
