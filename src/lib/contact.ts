import { isValidEmail, isValidPhone } from "@/lib/validation";

export type ContactFormData = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  applicants: string;
  visaType: string;
  destination: string;
  travelDate: string;
  details: string;
};

export type ContactErrors = Partial<Record<keyof ContactFormData, string>>;

export const VISA_TYPES: Record<string, string> = {
  single: "Single Entry Tourist Visa",
  multiple: "Multiple Entry Tourist Visa",
  evisa: "e-Visa / Visa on Arrival",
};

export function validateContact(form: ContactFormData): ContactErrors {
  const errors: ContactErrors = {};
  if (!form.firstName.trim()) errors.firstName = "First name is required";
  if (!form.lastName.trim()) errors.lastName = "Last name is required";
  if (!isValidEmail(form.email)) errors.email = "Enter a valid email";
  if (!isValidPhone(form.phone)) errors.phone = "Enter a valid phone number";
  if (!VISA_TYPES[form.visaType]) errors.visaType = "Select a visa type";
  if (!form.destination.trim()) errors.destination = "Destination is required";
  return errors;
}

/** Plain-text email sent to the GVS team for each enquiry. */
export function formatEnquiryEmail(form: ContactFormData): { subject: string; text: string } {
  const name = `${form.firstName.trim()} ${form.lastName.trim()}`;
  const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
  const subject = oneLine(`New enquiry: ${name} – ${form.destination}`).slice(0, 200);

  const rows: [string, string][] = [
    ["Name", name],
    ["Email", form.email.trim()],
    ["Phone / WhatsApp", form.phone.trim()],
    ["Company", form.company.trim() || "—"],
    ["Applicants", form.applicants || "—"],
    ["Visa type", VISA_TYPES[form.visaType] ?? form.visaType],
    ["Destination", form.destination.trim()],
    ["Travel date", form.travelDate || "—"],
  ];
  const text = [
    "New enquiry from the GVS website contact form.",
    "",
    ...rows.map(([label, value]) => `${label}: ${oneLine(value)}`),
    "",
    "Additional details:",
    form.details.trim() || "—",
  ].join("\n");

  return { subject, text };
}
