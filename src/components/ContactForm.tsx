"use client";

import { useState, type FormEvent } from "react";
import { validateContact, type ContactErrors, type ContactFormData } from "@/lib/contact";
import { sendEnquiry } from "@/server/contact/actions";

type FormState = ContactFormData;
type Errors = ContactErrors;

const initialState: FormState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  company: "",
  applicants: "1",
  visaType: "",
  destination: "",
  travelDate: "",
  details: "",
};

export function ContactForm() {
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [website, setWebsite] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    const nextErrors = validateContact(form);
    setErrors(nextErrors);
    setSendError("");
    if (Object.keys(nextErrors).length > 0) return;

    setSending(true);
    try {
      const result = await sendEnquiry(form, website);
      if (result.ok) {
        setSubmitted(true);
        setForm(initialState);
      } else {
        if (result.errors) setErrors(result.errors);
        setSendError(result.message ?? "");
      }
    } catch {
      setSendError("Sorry, we couldn't send your enquiry. Please call or WhatsApp us on +91 98105 45760.");
    } finally {
      setSending(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-card border border-card-border bg-surface p-8 text-center">
        <p className="font-display text-xl font-semibold text-foreground">Thanks — we&apos;ll call you back shortly!</p>
        <button onClick={() => setSubmitted(false)} className="mt-4 text-sm text-accent underline">
          Submit another inquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-card border border-card-border bg-surface p-8">
      {/* Honeypot: hidden from people, filled in by spam bots. */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px opacity-0"
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <input
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            placeholder="First Name"
            className="w-full rounded-btn border border-card-border bg-background px-4 py-3 text-sm text-foreground"
          />
          {errors.firstName && <p className="mt-1 text-xs text-difficulty-hard">{errors.firstName}</p>}
        </div>
        <div>
          <input
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            placeholder="Last Name"
            className="w-full rounded-btn border border-card-border bg-background px-4 py-3 text-sm text-foreground"
          />
          {errors.lastName && <p className="mt-1 text-xs text-difficulty-hard">{errors.lastName}</p>}
        </div>
        <div>
          <input
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="Business Email"
            type="email"
            className="w-full rounded-btn border border-card-border bg-background px-4 py-3 text-sm text-foreground"
          />
          {errors.email && <p className="mt-1 text-xs text-difficulty-hard">{errors.email}</p>}
        </div>
        <div>
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="Phone / WhatsApp"
            className="w-full rounded-btn border border-card-border bg-background px-4 py-3 text-sm text-foreground"
          />
          {errors.phone && <p className="mt-1 text-xs text-difficulty-hard">{errors.phone}</p>}
        </div>
        <input
          value={form.company}
          onChange={(e) => setForm({ ...form, company: e.target.value })}
          placeholder="Company Name (optional)"
          className="w-full rounded-btn border border-card-border bg-background px-4 py-3 text-sm text-foreground"
        />
        <select
          value={form.applicants}
          onChange={(e) => setForm({ ...form, applicants: e.target.value })}
          className="w-full rounded-btn border border-card-border bg-background px-4 py-3 text-sm text-foreground"
        >
          <option value="1">1 person</option>
          <option value="2-5">2–5</option>
          <option value="5-10">5–10</option>
          <option value="10-20">10–20</option>
          <option value="20+">20+ people</option>
        </select>
        <div>
          <select
            value={form.visaType}
            onChange={(e) => setForm({ ...form, visaType: e.target.value })}
            className="w-full rounded-btn border border-card-border bg-background px-4 py-3 text-sm text-foreground"
          >
            <option value="">Select type</option>
            <option value="single">Single Entry Tourist Visa</option>
            <option value="multiple">Multiple Entry Tourist Visa</option>
            <option value="evisa">e-Visa / Visa on Arrival</option>
          </select>
          {errors.visaType && <p className="mt-1 text-xs text-difficulty-hard">{errors.visaType}</p>}
        </div>
        <div>
          <input
            value={form.destination}
            onChange={(e) => setForm({ ...form, destination: e.target.value })}
            placeholder="e.g. USA, UK, Canada"
            className="w-full rounded-btn border border-card-border bg-background px-4 py-3 text-sm text-foreground"
          />
          {errors.destination && <p className="mt-1 text-xs text-difficulty-hard">{errors.destination}</p>}
        </div>
        <input
          value={form.travelDate}
          onChange={(e) => setForm({ ...form, travelDate: e.target.value })}
          type="date"
          className="w-full rounded-btn border border-card-border bg-background px-4 py-3 text-sm text-foreground"
        />
        <textarea
          value={form.details}
          onChange={(e) => setForm({ ...form, details: e.target.value })}
          placeholder="Additional Details"
          rows={3}
          className="w-full rounded-btn border border-card-border bg-background px-4 py-3 text-sm text-foreground md:col-span-2"
        />
      </div>
      <button
        type="submit"
        disabled={sending}
        className="mt-6 w-full rounded-btn bg-[linear-gradient(135deg,var(--gradient-cta-start),var(--gradient-cta-end))] py-3 text-sm font-semibold text-white disabled:opacity-70 md:w-auto md:px-8"
      >
        {sending ? "Sending…" : <>Submit Inquiry — We&apos;ll Call You Back</>}
      </button>
      {sendError && (
        <p role="alert" className="mt-3 text-sm text-difficulty-hard">
          {sendError}
        </p>
      )}
      <p className="mt-3 text-xs text-foreground-secondary">🔒 Your information is confidential. No spam — ever.</p>
    </form>
  );
}
