"use server";

import { formatEnquiryEmail, validateContact, type ContactErrors, type ContactFormData } from "@/lib/contact";

export type SendEnquiryResult = { ok: true } | { ok: false; errors?: ContactErrors; message?: string };

const DEFAULT_TO = "mktg.getvisaservices@gmail.com";
// Resend's shared sender works until a domain is verified in Resend.
const DEFAULT_FROM = "GVS Website <onboarding@resend.dev>";
const FAILURE_MESSAGE = "Sorry, we couldn't send your enquiry. Please call or WhatsApp us on +91 98105 45760.";

const FIELDS: (keyof ContactFormData)[] = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "company",
  "applicants",
  "visaType",
  "destination",
  "travelDate",
  "details",
];

export async function sendEnquiry(input: ContactFormData, honeypot = ""): Promise<SendEnquiryResult> {
  // Bots fill the hidden field; pretend it worked and send nothing.
  if (honeypot) return { ok: true };

  // Rebuild from known fields only, as strings with a sane length.
  const form = Object.fromEntries(
    FIELDS.map((key) => [key, String(input?.[key] ?? "").slice(0, key === "details" ? 5000 : 300)]),
  ) as ContactFormData;

  const errors = validateContact(form);
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("sendEnquiry: RESEND_API_KEY is not set, enquiry not emailed");
    return { ok: false, message: FAILURE_MESSAGE };
  }

  const { subject, text } = formatEnquiryEmail(form);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "User-Agent": "gvs-website/1.0",
      },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM,
        to: [process.env.CONTACT_TO_EMAIL || DEFAULT_TO],
        reply_to: [form.email.trim()],
        subject,
        text,
      }),
    });
    if (!res.ok) {
      console.error("sendEnquiry: Resend returned", res.status, await res.text());
      return { ok: false, message: FAILURE_MESSAGE };
    }
  } catch (err) {
    console.error("sendEnquiry: request to Resend failed", err);
    return { ok: false, message: FAILURE_MESSAGE };
  }

  return { ok: true };
}
