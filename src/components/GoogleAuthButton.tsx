"use client";

import { useEffect, useRef, useState } from "react";
import { FcGoogle } from "react-icons/fc";
import { authClient } from "@/lib/auth-client";
import { Button } from "./ui";

type GoogleAuthButtonProps = {
  callbackURL: string;
  errorCallbackURL: string;
  disabled?: boolean;
  onError?: (message: string | null) => void;
};

function startErrorMessage(error: { status?: number; code?: string }): string {
  if (error.status === 429) {
    return "Too many sign-in attempts. Please wait a minute and try again.";
  }
  if (error.status === 404 || error.code === "PROVIDER_NOT_FOUND") {
    return "Google sign-in isn't available right now. Please use email and password or try again later.";
  }
  return "We couldn't start Google sign-in. Please check your connection and try again.";
}

export default function GoogleAuthButton({
  callbackURL,
  errorCallbackURL,
  disabled = false,
  onError,
}: GoogleAuthButtonProps) {
  const [loading, setLoading] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => {
    // Reset if the browser restores this page from its back/forward cache
    // after the user leaves for Google or cancels there.
    const reset = () => {
      inFlight.current = false;
      setLoading(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function handleGoogleSignIn() {
    if (inFlight.current || disabled) return;
    inFlight.current = true;
    setLoading(true);
    onError?.(null);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL,
        errorCallbackURL,
      });
      if (result.error) {
        onError?.(startErrorMessage(result.error));
        inFlight.current = false;
        setLoading(false);
      }
      // On success Better Auth's redirect plugin sends the browser to Google;
      // keep the button locked until the page unloads (or pageshow resets it).
    } catch {
      onError?.("We couldn't reach the Google sign-in service. Check your connection and try again.");
      inFlight.current = false;
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      loading={loading}
      disabled={disabled}
      onClick={() => void handleGoogleSignIn()}
      className="w-full"
    >
      {!loading ? <FcGoogle className="h-5 w-5 shrink-0" aria-hidden /> : null}
      {loading ? "Connecting to Google…" : "Continue with Google"}
    </Button>
  );
}
