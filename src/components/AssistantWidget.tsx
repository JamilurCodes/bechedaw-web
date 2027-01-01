"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Bot, MapPin, Send, Sparkles, X } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import type { AssistantListing, AssistantReply } from "@/lib/types";
import SafeImage from "./SafeImage";

type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  content: string;
  listings?: AssistantListing[];
  total?: number;
  error?: boolean;
};

const SUGGESTIONS = [
  "Used phone under 25,000 in Dhaka",
  "Best value furniture for a small flat",
  "How do payments work on Bechedaw?",
];

const GREETING: ChatMessage = {
  id: 0,
  role: "assistant",
  content:
    "Hi! I'm Bechedaw Assistant. Tell me what you're looking for — a product, a budget and your city — and I'll find real listings from Bechedaw sellers.",
};

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const counter = useRef(0);
  const requestRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  useEffect(() => {
    if (!open) requestRef.current?.abort();
  }, [open]);

  useEffect(() => {
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || loading) return;
    if (message.length > 600) {
      setMessages((prev) => [
        ...prev,
        { id: ++counter.current, role: "assistant", content: "Please keep your message under 600 characters.", error: true },
      ]);
      return;
    }
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    counter.current += 1;
    const userMessage: ChatMessage = { id: counter.current, role: "user", content: message };
    const history = messages
      .filter((m) => !m.error)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 400) }));
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    try {
      const reply = await apiFetch<AssistantReply>("/assistant/chat", {
        method: "POST",
        auth: "optional",
        body: { message, history },
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setMessages((prev) => [
        ...prev,
        {
          id: ++counter.current,
          role: "assistant",
          content: reply.message,
          listings: reply.listings || [],
          total: reply.resultTotal,
        },
      ]);
    } catch (error) {
      if (controller.signal.aborted || (error instanceof Error && error.name === "AbortError")) return;
      const message =
        error instanceof ApiError && error.status === 401
          ? "Please sign in to chat with Bechedaw Assistant. Your session is still active on other pages."
          : error instanceof ApiError
            ? error.message
            : "Bechedaw Assistant is unavailable right now. Please try again.";
      setMessages((prev) => [...prev, { id: ++counter.current, role: "assistant", content: message, error: true }]);
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  }

  return (
    <>
      <button
        ref={toggleRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close Bechedaw Assistant" : "Ask Bechedaw Assistant"}
        aria-expanded={open}
        className="fixed right-4 bottom-4 z-[70] flex h-14 items-center gap-2 rounded-full bg-brand-700 px-4 text-sm font-semibold text-white shadow-[var(--shadow-pop)] transition hover:bg-brand-800 sm:right-6 sm:bottom-6"
      >
        {open ? <X className="h-5 w-5" aria-hidden /> : <Sparkles className="h-5 w-5 text-accent-300" aria-hidden />}
        <span className="hidden sm:inline">{open ? "Close" : "Ask Bechedaw"}</span>
      </button>

      <AnimatePresence>
        {open ? (
        <motion.section
          key="assistant-panel"
          aria-label="Bechedaw Assistant"
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.97 }}
          transition={{ type: "spring", stiffness: 340, damping: 30 }}
          className="fixed inset-x-3 bottom-20 z-[65] flex max-h-[72vh] origin-bottom-right flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[var(--shadow-pop)] sm:inset-x-auto sm:right-6 sm:bottom-24 sm:h-[560px] sm:w-[400px]"
        >
          <header className="flex items-center gap-3 border-b border-stone-100 bg-brand-800 px-4 py-3.5 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
              <Bot className="h-5 w-5 text-accent-300" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg leading-tight font-semibold">Bechedaw Assistant</h2>
              <p className="text-xs text-brand-100/80">Grounded in live Bechedaw listings</p>
            </div>
          </header>

          <div
            ref={listRef}
            role="log"
            aria-label="Conversation with Bechedaw Assistant"
            aria-live="polite"
            aria-relevant="additions text"
            aria-busy={loading}
            className="flex-1 space-y-4 overflow-y-auto bg-cream/60 px-4 py-4"
          >
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[88%] space-y-2.5 ${message.role === "user" ? "items-end" : ""}`}>
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                      message.role === "user"
                        ? "rounded-br-md bg-brand-700 text-white"
                        : message.error
                          ? "rounded-bl-md border border-amber-200 bg-amber-50 text-amber-900"
                          : "rounded-bl-md border border-stone-200 bg-white text-stone-800"
                    }`}
                  >
                    {message.content}
                    {message.error && message.content.includes("sign in") ? (
                      <>
                        {" "}
                        <Link href="/login" className="font-semibold underline" onClick={() => setOpen(false)}>
                          Sign in
                        </Link>
                      </>
                    ) : null}
                  </div>
                  {message.listings && message.listings.length > 0 ? (
                    <ul className="space-y-2">
                      {message.listings.map((listing) => (
                        <li key={listing.id}>
                          <Link
                            href={listing.url}
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-2.5 transition hover:border-brand-300 hover:bg-brand-50/40"
                          >
                            <SafeImage
                              src={listing.image}
                              alt={listing.title}
                              className="h-14 w-14 shrink-0 rounded-lg object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-1 text-sm font-semibold text-stone-900">{listing.title}</p>
                              <p className="text-sm font-bold text-brand-800">
                                {formatMoney(listing.price, listing.currency)}
                              </p>
                              <p className="flex items-center gap-1 truncate text-xs text-stone-500">
                                <MapPin className="h-3 w-3" aria-hidden /> {listing.location} · {listing.condition}
                                {!listing.available ? " · Sold" : ""}
                              </p>
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {message.role === "assistant" && message.total && message.total > (message.listings?.length || 0) ? (
                    <p className="text-xs text-stone-500">
                      Showing {message.listings?.length} of {message.total} matches.{" "}
                      <Link href="/listings" className="font-medium text-brand-700 underline" onClick={() => setOpen(false)}>
                        Browse all
                      </Link>
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
            {loading ? (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-500">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      className="h-2 w-2 rounded-full bg-brand-500"
                      animate={{ y: [0, -4, 0], opacity: [1, 0.45, 1] }}
                      transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut", delay: dot * 0.12 }}
                    />
                  ))}
                  <span className="ml-1">Searching listings…</span>
                </div>
              </div>
            ) : null}
            {messages.length === 1 && !loading ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void send(suggestion)}
                    className="rounded-full border border-brand-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-brand-800 transition hover:bg-brand-50"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <form
            className="flex items-end gap-2 border-t border-stone-100 bg-white px-3 py-3"
            onSubmit={(event) => {
              event.preventDefault();
              void send(input);
            }}
          >
            <label htmlFor="assistant-input" className="sr-only">
              Message Bechedaw Assistant
            </label>
            <textarea
              ref={inputRef}
              id="assistant-input"
              rows={1}
              value={input}
              maxLength={600}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(input);
                }
              }}
              placeholder="e.g. Used laptop under 40,000 in Dhaka"
              className="field-input max-h-28 min-h-10 flex-1 resize-none py-2.5"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" aria-hidden />
            </button>
          </form>
        </motion.section>
        ) : null}
      </AnimatePresence>
    </>
  );
}
