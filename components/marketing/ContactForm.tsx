"use client";

import { useState, type FormEvent } from "react";
import { SubmitButton } from "@/components/ui/SubmitButton";

type Status = "idle" | "submitting" | "success" | "error";

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    setErrorMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactName: formData.get("name"),
          contactEmail: formData.get("email"),
          message: formData.get("message"),
          company: formData.get("company"), // honeypot — see route.ts
        }),
      });

      if (!res.ok) {
        setErrorMessage(
          res.status === 422
            ? "Check that every field is filled in correctly and try again."
            : "Something went wrong. Please try again.",
        );
        setStatus("error");
        return;
      }

      setStatus("success");
      form.reset();
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <p role="status" className="text-base text-ink/70">
        Message sent — a reply will come by email soon.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="block text-sm text-ink/70">
            Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            className="mt-2 w-full border-b border-ink/20 bg-transparent py-2 text-ink outline-none transition-colors duration-200 focus:border-ink"
          />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm text-ink/70">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="mt-2 w-full border-b border-ink/20 bg-transparent py-2 text-ink outline-none transition-colors duration-200 focus:border-ink"
          />
        </div>
      </div>

      <div>
        <label htmlFor="message" className="block text-sm text-ink/70">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          required
          minLength={20}
          maxLength={3000}
          rows={5}
          className="mt-2 w-full border-b border-ink/20 bg-transparent py-2 text-ink outline-none transition-colors duration-200 focus:border-ink"
        />
      </div>

      {/* Honeypot — visually hidden and removed from the tab order and
          accessibility tree, so it's invisible to real users but present
          for simple bots that auto-fill every field. Real protection
          happens server-side in route.ts; see that file's comment. */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px overflow-hidden"
      >
        <label htmlFor="company">Company</label>
        <input
          id="company"
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div role="status" aria-live="polite">
        {status === "error" && errorMessage && (
          <p className="text-sm text-danger">{errorMessage}</p>
        )}
      </div>

      <SubmitButton disabled={status === "submitting"}>
        {status === "submitting" ? "Sending…" : "Send Message"}
      </SubmitButton>
    </form>
  );
}
