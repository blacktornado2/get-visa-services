import { describe, it, expect } from "vitest";
import { countries } from "@/server/__fixtures__/countries";
import { rowToCountry, countryToRow } from "./mappers";
import type { CountryRow } from "@/server/db/schema";

function asRow(country: (typeof countries)[number]): CountryRow {
  return { ...countryToRow(country), updatedAt: new Date() } as CountryRow;
}

describe("country mappers", () => {
  it("round-trips every one of the real countries without loss", () => {
    expect(countries.length).toBe(43);
    for (const original of countries) {
      expect(rowToCountry(asRow(original))).toStrictEqual(original);
    }
  });

  it("omits optional keys entirely when the column is null", () => {
    const row = asRow(countries[0]);
    const result = rowToCountry({
      ...row,
      lengthOfStay: null,
      packages: null,
      documents: null,
      faqs: null,
      landmarkImageUrl: null,
      sceneryImageUrl: null,
    });
    expect("lengthOfStay" in result).toBe(false);
    expect("packages" in result).toBe(false);
    expect("documents" in result).toBe(false);
    expect("faqs" in result).toBe(false);
    expect("landmarkImageUrl" in result).toBe(false);
  });

  it("omits related-content settings left at the default, and keeps changed ones", () => {
    const row = asRow(countries[0]);
    expect(row.autoRelatedPosts).toBe(true);
    expect(row.similarCountryCodes).toEqual([]);
    expect("relatedPosts" in rowToCountry(row)).toBe(false);

    const custom = rowToCountry({ ...row, autoSimilarCountries: false, similarCountryCodes: ["de"] });
    expect(custom.similarCountries).toEqual({ auto: false, picks: ["de"] });
    // Automatic but with picks kept from an earlier manual setting.
    const kept = rowToCountry({ ...row, relatedPostSlugs: ["x"] });
    expect(kept.relatedPosts).toEqual({ auto: true, picks: ["x"] });
  });

  it("preserves image urls when present", () => {
    const row = { ...asRow(countries[0]), landmarkImageUrl: "https://blob/x.jpg", sceneryImageUrl: null };
    expect(rowToCountry(row).landmarkImageUrl).toBe("https://blob/x.jpg");
  });

  it("converts undefined optionals to null columns", () => {
    const row = countryToRow({ ...countries[0], lengthOfStay: undefined, packages: undefined });
    expect(row.lengthOfStay).toBeNull();
    expect(row.packages).toBeNull();
  });

  it("keeps fee and processing as the original display strings", () => {
    const france = countries.find((c) => c.code === "fr")!;
    const row = countryToRow(france);
    expect(row.fee).toBe(france.fee);
    expect(row.processing).toBe(france.processing);
  });
});
