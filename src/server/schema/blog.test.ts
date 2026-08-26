import { describe, it, expect } from "vitest";
import { blogBlockSchema, isAbsoluteUrlOrSitePath } from "./blog";

describe("isAbsoluteUrlOrSitePath", () => {
  it("accepts an absolute URL", () => {
    expect(isAbsoluteUrlOrSitePath("https://boi.gov.in")).toBe(true);
  });

  it("accepts a path starting with /", () => {
    expect(isAbsoluteUrlOrSitePath("/blog/schengen-guide")).toBe(true);
  });

  it("rejects a bare string", () => {
    expect(isAbsoluteUrlOrSitePath("contact-us")).toBe(false);
  });

  it("rejects an empty string", () => {
    expect(isAbsoluteUrlOrSitePath("")).toBe(false);
  });
});

describe("blogBlockSchema (link)", () => {
  const valid = { type: "link" as const, text: "Book of India", href: "https://boi.gov.in", newTab: true };

  it("accepts a link block with an absolute URL", () => {
    expect(blogBlockSchema.parse(valid)).toEqual(valid);
  });

  it("accepts a link block with a site-relative path", () => {
    const parsed = blogBlockSchema.parse({ ...valid, href: "/contact" });
    expect(parsed).toEqual({ ...valid, href: "/contact" });
  });

  it("rejects a bare-string href", () => {
    expect(blogBlockSchema.safeParse({ ...valid, href: "contact-us" }).success).toBe(false);
  });

  it("rejects an empty href", () => {
    expect(blogBlockSchema.safeParse({ ...valid, href: "" }).success).toBe(false);
  });

  it("rejects an empty text", () => {
    expect(blogBlockSchema.safeParse({ ...valid, text: "" }).success).toBe(false);
  });
});
