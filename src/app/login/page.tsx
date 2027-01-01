"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, LockKeyhole, ShieldCheck, Store, TriangleAlert } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { dashboardHomeForRole, safeNextPath } from "@/lib/navigation";
import { oauthErrorMessage } from "@/lib/oauth";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { Alert, Button, Field, Input, PageLoader } from "@/components/ui";

function LoginForm() {
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const safeNext = safeNextPath(nextParam);
  const registered = searchParams.get("registered") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(() => oauthErrorMessage(searchParams.get("error")));
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      const message = "Please enter your email and password.";
      setError(message);
      setFieldErrors({
        ...(!trimmedEmail ? { email: "Enter your email address." } : {}),
        ...(!password ? { password: "Enter your password." } : {}),
      });
      document.getElementById(!trimmedEmail ? "login-email" : "login-password")?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const result = await authClient.signIn.email({ email: trimmedEmail, password, rememberMe: true });
      if (result.error) {
        const status = result.error.status;
        const message =
          status === 429
            ? "Too many sign-in attempts. Please wait a minute and try again."
            : status === 403
              ? result.error.message || "Your account has been suspended. Please contact support."
              : "Incorrect email or password. Please check your details and try again.";
        setError(message);
        setSubmitting(false);
        return;
      }
      const user = result.data?.user as { role?: string; sellerStatus?: string | null } | undefined;
      const target = safeNext || dashboardHomeForRole(user?.role, user?.sellerStatus);
      // Full navigation guarantees proxy + server components see the new cookie.
      window.location.assign(target);
    } catch {
      setError("We couldn't reach the sign-in service. Check your connection and try again.");
      setSubmitting(false);
    }
  }

  const registerHref = `/register${nextParam ? `?next=${encodeURIComponent(nextParam)}` : ""}`;
  const callbackURL = safeNext || "/dashboard";
  const errorCallbackURL = safeNext ? `/login?next=${encodeURIComponent(safeNext)}` : "/login";

  return (
    <div className="container-page py-12">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-[var(--shadow-card)] lg:grid-cols-[1fr_1.05fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 p-10 text-white lg:flex">
          <div aria-hidden className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-accent-400/25 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-brand-400/25 blur-3xl" />
          <div className="relative">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-400 text-brand-950">
              <Store className="h-6 w-6" aria-hidden />
            </span>
            <h2 className="mt-6 font-display text-3xl leading-tight font-semibold">Welcome back to Bechedaw.com</h2>
            <p className="mt-3 text-sm leading-relaxed text-brand-50/80">
              Pick up right where you left off — track orders, manage your listings, or find something new from verified
              sellers in your community.
            </p>
          </div>
          <ul className="relative mt-10 space-y-4 text-sm text-brand-50/85">
            <li className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent-300" aria-hidden />
              One account to buy and sell — sellers can shop too.
            </li>
            <li className="flex items-start gap-3">
              <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-accent-300" aria-hidden />
              Your session is stored in a secure, HttpOnly cookie.
            </li>
          </ul>
        </aside>

        <div className="p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.18em] text-brand-700 uppercase">Sign in</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-stone-900">Welcome back</h1>
          <p className="mt-2 text-sm text-stone-600">
            New to Bechedaw?{" "}
            <Link href={registerHref} className="font-semibold text-brand-700 hover:underline">
              Create an account
            </Link>
          </p>

          {registered ? (
            <Alert tone="success" className="mt-5">
              Account created. Sign in to continue.
            </Alert>
          ) : null}
          {safeNext ? (
            <Alert tone="info" className="mt-5">
              Sign in to continue to that page.
            </Alert>
          ) : null}
          {error ? (
            <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="mt-6">
            <GoogleAuthButton
              callbackURL={callbackURL}
              errorCallbackURL={errorCallbackURL}
              disabled={submitting}
              onError={setError}
            />
          </div>
          <div className="my-5 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-stone-200" />
            <span className="text-[11px] font-semibold tracking-[0.16em] text-stone-500 uppercase">
              Or continue with
            </span>
            <span className="h-px flex-1 bg-stone-200" />
          </div>

          <form className="space-y-4" onSubmit={onSubmit} noValidate>
            <Field label="Email address" htmlFor="login-email" required error={fieldErrors.email}>
              <Input
                id="login-email"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </Field>
            <Field label="Password" htmlFor="login-password" required error={fieldErrors.password}>
              <div className="relative">
                <Input
                  id="login-password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Your password"
                  className="pr-16"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute top-1/2 right-1 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-lg text-xs font-semibold text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </Field>
            <Button type="submit" size="lg" loading={submitting} className="w-full">
              Sign in <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          </form>

          <p className="mt-6 rounded-xl bg-cream px-4 py-3 text-xs leading-relaxed text-stone-600">
            Having trouble signing in? Make sure you&apos;re using the email and password you registered with. If you
            created your account with Google, use the Google button above. Still stuck?{" "}
            <Link href="/contact" className="font-semibold text-brand-700 hover:underline">
              Contact support
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const fallback = (
    <div className="container-page py-12">
      <PageLoader label="Preparing sign in…" />
    </div>
  );
  return (
    <Suspense fallback={fallback}>
      <LoginForm />
    </Suspense>
  );
}
