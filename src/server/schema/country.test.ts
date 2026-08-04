import { describe, it, expect } from "vitest";
import { countryInputSchema } from "./country";

const valid = {
  code: "fr",
  name: "France",
  flag: "🇫🇷",
  region: "europe",
  type: "Schengen Visa",
  entry: "Single/Multiple",
  processing: "10–15 days",
  processingDaysEstimate: 15,
  fee: "₹8,500",
  evisa: false,
  visaCategory: "embassy",
  difficulty: "Moderate",
  popular: true,
  notes: "Bank statements required.",
};

describe("countryInputSchema", () => {
  it("accepts a minimal valid country", () => {
    expect(countryInputSchema.parse(valid).code).toBe("fr");
  });

  it("rejects a code that is not two lowercase letters", () => {
    expect(countryInputSchema.safeParse({ ...valid, code: "FRA" }).success).toBe(false);
    expect(countryInputSchema.safeParse({ ...valid, code: "f" }).success).toBe(false);
  });

  it("rejects an unknown region", () => {
    expect(countryInputSchema.safeParse({ ...valid, region: "antarctica" }).success).toBe(false);
  });

  it("rejects an unknown difficulty", () => {
    expect(countryInputSchema.safeParse({ ...valid, difficulty: "easy" }).success).toBe(false);
  });

  it("rejects a negative processing estimate", () => {
    expect(countryInputSchema.safeParse({ ...valid, processingDaysEstimate: -1 }).success).toBe(false);
  });

  it("accepts packages with features", () => {
    const parsed = countryInputSchema.parse({
      ...valid,
      packages: [{ name: "Standard", price: "₹3,000 + GST", features: ["A", "B"] }],
    });
    expect(parsed.packages?.[0].features).toEqual(["A", "B"]);
  });

  it("rejects a package with no name", () => {
    const result = countryInputSchema.safeParse({
      ...valid,
      packages: [{ name: "", price: "₹3,000", features: [] }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an faq missing an answer", () => {
    const result = countryInputSchema.safeParse({ ...valid, faqs: [{ question: "Q?" }] });
    expect(result.success).toBe(false);
  });

  it("accepts null image urls", () => {
    const parsed = countryInputSchema.parse({ ...valid, landmarkImageUrl: null, sceneryImageUrl: null });
    expect(parsed.landmarkImageUrl).toBeNull();
  });
});
