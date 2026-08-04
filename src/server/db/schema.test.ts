import { describe, it, expect } from "vitest";
import { countries, blogPosts } from "./schema";
import { getTableConfig } from "drizzle-orm/pg-core";

describe("countries table", () => {
  const config = getTableConfig(countries);

  it("is named countries", () => {
    expect(config.name).toBe("countries");
  });

  it("has code as the only primary key", () => {
    const pks = config.columns.filter((c) => c.primary).map((c) => c.name);
    expect(pks).toEqual(["code"]);
  });

  it("stores fee and processing as text, not numeric", () => {
    const byName = Object.fromEntries(config.columns.map((c) => [c.name, c.getSQLType()]));
    expect(byName.fee).toBe("text");
    expect(byName.processing).toBe("text");
    expect(byName.processing_days_estimate).toBe("integer");
  });

  it("makes the four optional fields nullable", () => {
    const byName = Object.fromEntries(config.columns.map((c) => [c.name, c.notNull]));
    expect(byName.length_of_stay).toBe(false);
    expect(byName.packages).toBe(false);
    expect(byName.documents).toBe(false);
    expect(byName.faqs).toBe(false);
  });

  it("constrains the enum columns", () => {
    const checks = config.checks.map((c) => c.name);
    expect(checks).toContain("countries_region_check");
    expect(checks).toContain("countries_visa_category_check");
    expect(checks).toContain("countries_difficulty_check");
  });
});

describe("blog_posts table", () => {
  const config = getTableConfig(blogPosts);

  it("is named blog_posts with slug as primary key", () => {
    expect(config.name).toBe("blog_posts");
    expect(config.columns.filter((c) => c.primary).map((c) => c.name)).toEqual(["slug"]);
  });

  it("stores content as jsonb and requires it", () => {
    const content = config.columns.find((c) => c.name === "content");
    expect(content?.getSQLType()).toBe("jsonb");
    expect(content?.notNull).toBe(true);
  });
});
