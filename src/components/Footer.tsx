"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, MapPin, ShieldCheck, Store } from "lucide-react";
import { useToast } from "./toast";

const columns = [
  {
    title: "Marketplace",
    links: [
      { href: "/listings", label: "Browse listings" },
      { href: "/categories", label: "Categories" },
      { href: "/listings?sort=popular", label: "Popular picks" },
      { href: "/become-seller", label: "Sell on Bechedaw" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/contact", label: "Contact" },
      { href: "/terms", label: "Terms & safety" },
    ],
  },
  {
    title: "Your account",
    links: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/dashboard/user/orders", label: "My orders" },
      { href: "/dashboard/user/wishlist", label: "Wishlist" },
      { href: "/register", label: "Create account" },
    ],
  },
];

export default function Footer() {
  const toast = useToast();
  const [email, setEmail] = useState("");

  return (
    <footer className="mt-20 border-t border-stone-200 bg-brand-950 text-brand-100">
      <div className="container-page grid gap-10 py-14 lg:grid-cols-[1.3fr_2fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5 text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-400 text-brand-950">
              <Store className="h-5 w-5" aria-hidden />
            </span>
            <span className="font-display text-2xl font-semibold tracking-tight">Bechedaw.com</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-100/75">
            A community marketplace for pre-owned goods — buy and sell quality items from verified sellers in your
            neighbourhood, with moderated listings and secure card payments.
          </p>
          <ul className="mt-5 space-y-2 text-sm text-brand-100/75">
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent-300" aria-hidden /> Verified sellers &amp; moderated listings
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-accent-300" aria-hidden /> Local deals, nationwide reach
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-accent-300" aria-hidden /> support@bechedaw.com
            </li>
          </ul>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-semibold tracking-[0.16em] text-accent-300 uppercase">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link href={link.href} className="text-sm text-brand-100/80 transition hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3 className="text-xs font-semibold tracking-[0.16em] text-accent-300 uppercase">Stay in the loop</h3>
            <p className="mt-4 text-sm text-brand-100/75">Occasional emails about new categories and seller tips.</p>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                  toast.error("Please enter a valid email address.");
                  return;
                }
                toast.success("Thanks! Newsletter signup is not connected to a mailing list yet.", "You're on the list");
                setEmail("");
              }}
            >
              <label htmlFor="footer-newsletter" className="sr-only">
                Email address
              </label>
              <input
                id="footer-newsletter"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="h-10 min-w-0 flex-1 rounded-lg border border-white/15 bg-white/10 px-3 text-sm text-white placeholder:text-brand-100/50 focus:border-accent-300 focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 shrink-0 rounded-lg bg-accent-400 px-3.5 text-sm font-semibold text-brand-950 transition hover:bg-accent-300"
              >
                Join
              </button>
            </form>
            <div className="mt-4 flex items-center gap-2">
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-white/20"
                aria-label="Bechedaw on X"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-sm font-bold text-white transition hover:bg-white/20"
                aria-label="Bechedaw on Facebook"
              >
                f
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-white/20"
                aria-label="Bechedaw on Instagram"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-brand-100/60 sm:flex-row">
          <p>© {new Date().getFullYear()} Bechedaw.com. All rights reserved.</p>
          <p>Buy and sell pre-owned goods with confidence.</p>
        </div>
      </div>
    </footer>
  );
}
