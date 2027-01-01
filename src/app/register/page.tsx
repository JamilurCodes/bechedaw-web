"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, ShieldCheck, ShoppingBag, Store, TriangleAlert } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { safeNextPath } from "@/lib/navigation";
import { oauthErrorMessage } from "@/lib/oauth";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { Button, Field, Input, PageLoader } from "@/components/ui";

type Intent = "buy" | "sell";
type RegisterFieldErrors = Partial<Record<"name" | "email" | "password" | "confirm", string>>;

function passwordProblem(password: string): string | null {
  if (password.length < 6) return "Password must be at least 6 characters long.";
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
    return "Password must include both uppercase and lowercase letters.";
  }
  return null;
}

function RegisterForm() {
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const safeNext = safeNextPath(nextParam);
  const initialIntent: Intent = searchParams.get("intent") === "sell" ? "sell" : "buy";

  const [intent, setIntent] = useState<Intent>(initialIntent);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(() => oauthErrorMessage(searchParams.get("error")));
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedName.length < 2) {
      const message = "Please enter your full name (at least 2 characters).";
      setError(message);
      setFieldErrors({ name: message });
      document.getElementById("register-name")?.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      const message = "Please enter a valid email address.";
      setError(message);
      setFieldErrors({ email: message });
      document.getElementById("register-email")?.focus();
      return;
    }
    const problem = passwordProblem(password);
    if (problem) {
      setError(problem);
      setFieldErrors({ password: problem });
      document.getElementById("register-password")?.focus();
      return;
    }
    if (password !== confirm) {
      const message = "Passwords do not match.";
      setError(message);
      setFieldErrors({ confirm: message });
      document.getElementById("register-confirm")?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const result = await authClient.signUp.email({
        name: trimmedName,
        email: trimmedEmail,
        password,
        signupIntent: intent,
      });
      if (result.error) {
        const status = result.error.status;
        const message =
          status === 422 || status === 400
            ? result.error.message || "Please check your details and try again."
            : status === 429
              ? "Too many sign-up attempts. Please wait a minute and try again."
              : result.error.message || "We couldn't create your account. The email may already be registered.";
        setError(message);
        setSubmitting(false);
        return;
      }
      const target = safeNext || (intent === "sell" ? "/dashboard/seller/status" : "/dashboard/user");
      // autoSignIn is enabled server-side, so the session cookie is already set.
      window.location.assign(target);
    } catch {
      setError("We couldn't reach the sign-up service. Check your connection and try again.");
      setSubmitting(false);
    }
  }

  const loginHref = `/login${nextParam ? `?next=${encodeURIComponent(nextParam)}` : ""}`;
  const googleCallbackURL = intent === "sell" ? "/become-seller" : safeNext || "/dashboard";
  const googleErrorParams = new URLSearchParams({ intent });
  if (safeNext) googleErrorParams.set("next", safeNext);
  const googleErrorCallbackURL = `/register?${googleErrorParams.toString()}`;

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
            <h2 className="mt-6 font-display text-3xl leading-tight font-semibold">Join your community marketplace</h2>
            <p className="mt-3 text-sm leading-relaxed text-brand-50/80">
              Create one Bechedaw account to shop pre-owned goods and — once approved — sell the things you no longer
              need.
            </p>
          </div>
          <ul className="relative mt-10 space-y-4 text-sm text-brand-50/85">
            <li className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent-300" aria-hidden />
              Moderated listings and verified sellers keep the marketplace trustworthy.
            </li>
            <li className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent-300" aria-hidden />
              Card payments are processed by Stripe and verified by Bechedaw before orders are confirmed.
            </li>
          </ul>
        </aside>

        <div className="p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.18em] text-brand-700 uppercase">Create account</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-stone-900">Get started</h1>
          <p className="mt-2 text-sm text-stone-600">
            Already have an account?{" "}
            <Link href={loginHref} className="font-semibold text-brand-700 hover:underline">
              Sign in
            </Link>
          </p>

          {error ? (
            <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          ) : null}

          <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
            <fieldset>
              <legend className="field-label">I want to…</legend>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    {
                      value: "buy",
                      icon: ShoppingBag,
                      title: "Buy things",
                      text: "Shop right away with a buyer account.",
                    },
                    {
                      value: "sell",
                      icon: Store,
                      title: "Buy & sell",
                      text: "Start a seller account — an admin reviews it.",
                    },
                  ] as const
                ).map((option) => {
                  const active = intent === option.value;
                  return (
                    <label key={option.value} className="block cursor-pointer">
                      <input
                        className="peer sr-only"
                        type="radio"
                        name="signup-intent"
                        value={option.value}
                        checked={active}
                        onChange={() => setIntent(option.value)}
                      />
                      <span
                        className={`relative block rounded-xl border-2 p-3 text-left transition peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2 ${
                          active ? "border-brand-600 bg-brand-50" : "border-stone-200 bg-white hover:border-stone-300"
                        }`}
                      >
                        <option.icon className={`h-5 w-5 ${active ? "text-brand-700" : "text-stone-500"}`} aria-hidden />
                        <span className="mt-2 block text-sm font-semibold text-stone-900">{option.title}</span>
                        <span className="mt-0.5 block text-xs leading-snug text-stone-600">{option.text}</span>
                        {active ? (
                          <span className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-700 text-white">
                            <Check className="h-3 w-3" aria-hidden />
                          </span>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </div>
              {intent === "sell" ? (
                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                  Seller accounts start as <strong>pending approval</strong>. After signing up, you&apos;ll submit your
                  business details and a verification document. You can still shop while you wait.
                </p>
              ) : null}
            </fieldset>

            <GoogleAuthButton
              callbackURL={googleCallbackURL}
              errorCallbackURL={googleErrorCallbackURL}
              disabled={submitting}
              onError={setError}
            />
            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-stone-200" />
              <span className="text-[11px] font-semibold tracking-[0.16em] text-stone-500 uppercase">
                Or continue with
              </span>
              <span className="h-px flex-1 bg-stone-200" />
            </div>

            <Field label="Full name" htmlFor="register-name" required error={fieldErrors.name}>
              <Input
                id="register-name"
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "register-name-error" : undefined}
                name="name"
                autoComplete="name"
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Ayesha Rahman"
              />
            </Field>
            <Field label="Email address" htmlFor="register-email" required error={fieldErrors.email}>
              <Input
                id="register-email"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Password"
                htmlFor="register-password"
                required
                error={fieldErrors.password}
                hint="At least 6 characters, with uppercase and lowercase letters."
              >
                <div className="relative">
                  <Input
                    id="register-password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={`register-password-hint${fieldErrors.password ? " register-password-error" : ""}`}
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Create a password"
                    className="pr-14"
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
              <Field label="Confirm password" htmlFor="register-confirm" required error={fieldErrors.confirm}>
                <Input
                  id="register-confirm"
                  aria-invalid={Boolean(fieldErrors.confirm)}
                  aria-describedby={fieldErrors.confirm ? "register-confirm-error" : undefined}
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  placeholder="Repeat your password"
                />
              </Field>
            </div>

            <Button type="submit" size="lg" loading={submitting} className="w-full">
              Create my {intent === "sell" ? "seller" : "buyer"} account <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
            <p className="text-center text-xs text-stone-500">
              By creating an account you agree to our{" "}
              <Link href="/terms" className="text-brand-950 underline underline-offset-2 hover:text-brand-700">
                Terms &amp; marketplace rules
              </Link>
              .
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  const fallback = (
    <div className="container-page py-12">
      <PageLoader label="Preparing sign up…" />
    </div>
  );
  return (
    <Suspense fallback={fallback}>
      <RegisterForm />
    </Suspense>
  );
}
