import { describe, it, expect } from "vitest";
import { parseInlineLinks } from "./inline-links";

describe("parseInlineLinks", () => {
  it("returns a single text segment when there is no link", () => {
    expect(parseInlineLinks("plain sentence, nothing to see")).toEqual([
      { type: "text", value: "plain sentence, nothing to see" },
    ]);
  });

  it("parses a link in the middle of a sentence", () => {
    expect(parseInlineLinks("Check the [fee schedule](https://boi.gov.in) before booking.")).toEqual([
      { type: "text", value: "Check the " },
      { type: "link", text: "fee schedule", href: "https://boi.gov.in" },
      { type: "text", value: " before booking." },
    ]);
  });

  it("parses a link at the very start with no leading text segment", () => {
    expect(parseInlineLinks("[Apply here](/contact) to get started.")).toEqual([
      { type: "link", text: "Apply here", href: "/contact" },
      { type: "text", value: " to get started." },
    ]);
  });

  it("parses a link at the very end with no trailing text segment", () => {
    expect(parseInlineLinks("See the [checklist](/checklist)")).toEqual([
      { type: "text", value: "See the " },
      { type: "link", text: "checklist", href: "/checklist" },
    ]);
  });

  it("parses multiple links in one string", () => {
    expect(parseInlineLinks("[One](/one) and [two](/two)")).toEqual([
      { type: "link", text: "One", href: "/one" },
      { type: "text", value: " and " },
      { type: "link", text: "two", href: "/two" },
    ]);
  });

  it("leaves malformed syntax (no closing paren) as plain text", () => {
    expect(parseInlineLinks("[broken](not-closed")).toEqual([{ type: "text", value: "[broken](not-closed" }]);
  });
});
