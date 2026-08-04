import { describe, it, expect } from "vitest";
import { parseDisplayDate, formatDisplayDate } from "./blog-dates";

describe("blog dates", () => {
  it("parses a display date into an ISO date", () => {
    expect(parseDisplayDate("28 Jun 2026")).toBe("2026-06-28");
  });

  it("zero-pads single-digit days", () => {
    expect(parseDisplayDate("5 Jan 2026")).toBe("2026-01-05");
  });

  it("formats an ISO date back for display", () => {
    expect(formatDisplayDate("2026-06-28")).toBe("28 Jun 2026");
  });

  it("round-trips every month", () => {
    for (let m = 1; m <= 12; m++) {
      const iso = `2026-${String(m).padStart(2, "0")}-15`;
      expect(parseDisplayDate(formatDisplayDate(iso))).toBe(iso);
    }
  });

  it("throws on an unrecognised month", () => {
    expect(() => parseDisplayDate("28 Xyz 2026")).toThrow(/Unrecognised month/);
  });
});
