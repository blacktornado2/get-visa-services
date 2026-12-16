import { describe, it, expect } from "vitest";
import { formatEnquiryEmail, validateContact, type ContactFormData } from "./contact";

const valid: ContactFormData = {
  firstName: "Asha",
  lastName: "Rao",
  email: "asha@example.com",
  phone: "+91 98765 43210",
  company: "",
  applicants: "2-5",
  visaType: "multiple",
  destination: "Japan",
  travelDate: "2027-03-01",
  details: "Family trip.\nNeed help with bank statements.",
};

describe("validateContact", () => {
  it("accepts a complete enquiry", () => {
    expect(validateContact(valid)).toEqual({});
  });
  it("flags missing and malformed fields", () => {
    const errors = validateContact({ ...valid, firstName: " ", email: "nope", visaType: "other", destination: "" });
    expect(Object.keys(errors).sort()).toEqual(["destination", "email", "firstName", "visaType"]);
  });
});

describe("formatEnquiryEmail", () => {
  it("puts the name and destination in a single-line subject", () => {
    const { subject } = formatEnquiryEmail({ ...valid, destination: "Japan\r\nBcc: x@y.com" });
    expect(subject).toBe("New enquiry: Asha Rao – Japan Bcc: x@y.com");
    expect(subject).not.toMatch(/[\r\n]/);
  });
  it("lists every field with readable labels", () => {
    const { text } = formatEnquiryEmail(valid);
    expect(text).toContain("Email: asha@example.com");
    expect(text).toContain("Visa type: Multiple Entry Tourist Visa");
    expect(text).toContain("Company: —");
    expect(text).toContain("Family trip.\nNeed help with bank statements.");
  });
});
