"use client";

import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { Button, Field, Input, Textarea } from "./ui";
import { useToast } from "./toast";

const TOPICS = [
  "General question",
  "Order or payment issue",
  "Seller application",
  "Report a listing or review",
  "Account access",
];

export default function ContactForm() {
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("General question");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanMessage = message.trim();
    if (cleanName.length < 2) return setError("Please enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return setError("Please enter a valid email address.");
    if (cleanMessage.length < 10) return setError("Please write at least 10 characters so we can help.");

    setSubmitting(true);
    try {
      const result = await apiFetch<{ accepted: boolean; delivered: boolean }>("/contact", {
        method: "POST",
        auth: "none",
        body: {
          name: cleanName,
          email: cleanEmail,
          subject,
          message: cleanMessage,
        },
      });

      const confirmation = result.delivered
        ? "Thanks for reaching out. Your message has been sent to the Bechedaw support team."
        : "Thanks for reaching out. Your message has been saved for the support team. Email delivery is not configured on this server, so for urgent issues please email support@bechedaw.com directly.";
      setSuccess(confirmation);
      toast.success(
        result.delivered ? "We'll get back to you by email." : "Saved for the support team.",
        "Message received",
      );
      setName("");
      setEmail("");
      setMessage("");
      setSubject("General question");
    } catch (err) {
      const messageText =
        err instanceof ApiError
          ? err.status === 429
            ? err.message || "Too many messages. Please wait a few minutes and try again."
            : err.message
          : "We couldn't send your message right now. Please try again or email support@bechedaw.com.";
      setError(messageText);
    } finally {
      setSubmitting(false);
    }
    return undefined;
  }

  return (
    <form onSubmit={onSubmit} className="card p-6 sm:p-8" noValidate aria-busy={submitting || undefined}>
      <h2 className="font-display text-2xl font-semibold text-stone-900">Send us a message</h2>
      <p className="mt-1 text-sm text-stone-600">Tell us what happened and we&apos;ll get back to you by email.</p>
      {error ? (
        <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {success}
        </p>
      ) : null}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Your name" htmlFor="contact-name" required>
          <Input
            id="contact-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            placeholder="Full name"
            required
          />
        </Field>
        <Field label="Email address" htmlFor="contact-email" required>
          <Input
            id="contact-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={254}
            placeholder="you@example.com"
            required
          />
        </Field>
      </div>
      <Field label="Topic" htmlFor="contact-subject" className="mt-4">
        <select id="contact-subject" value={subject} onChange={(event) => setSubject(event.target.value)} className="field-input">
          {TOPICS.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </select>
      </Field>
      <Field label="Message" htmlFor="contact-message" className="mt-4" required>
        <Textarea
          id="contact-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={1500}
          rows={5}
          placeholder="Share as much detail as you can — order numbers help."
          required
        />
      </Field>
      <Button type="submit" size="lg" className="mt-5" loading={submitting} disabled={submitting}>
        <Send className="h-4 w-4" aria-hidden /> {submitting ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
