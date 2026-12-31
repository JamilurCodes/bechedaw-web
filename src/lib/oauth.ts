/** Client-safe helpers for the Google OAuth redirect error flow. */

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  access_denied: "Google sign-in was cancelled. You can try again whenever you're ready.",
  account_not_linked:
    "An account with this email already exists. Sign in with your email and password instead.",
  unable_to_link_account:
    "We couldn't securely link your Google account. Sign in with your email and password instead.",
  account_already_linked_to_different_user:
    "That Google account is already linked to a different Bechedaw account. Try another Google account or sign in with email and password.",
  email_does_not_match:
    "The email on that Google account doesn't match this Bechedaw account. Use the matching Google account or sign in with email and password.",
  email_not_verified:
    "Google hasn't verified this email address, so we can't sign you in with it. Verify it with Google or use email and password.",
  email_not_found:
    "Google didn't share an email address for this account. Choose a Google account with an email or use email and password.",
  oauth_provider_not_found:
    "Google sign-in isn't available right now. Please use email and password or try again later.",
  state_mismatch: "Your Google sign-in session expired or couldn't be verified. Please try again.",
  state_not_found: "Your Google sign-in session expired or couldn't be verified. Please try again.",
  state_security_mismatch:
    "Your Google sign-in session expired or couldn't be verified. Please try again.",
  state_invalid: "Your Google sign-in session expired or couldn't be verified. Please try again.",
};

export function oauthErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  const normalized = code.trim().toLowerCase();
  if (!normalized) return null;
  return (
    OAUTH_ERROR_MESSAGES[normalized] ||
    "Google sign-in couldn't be completed. Please try again or use email and password."
  );
}
