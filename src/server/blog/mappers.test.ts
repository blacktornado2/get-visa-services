import { describe, it, expect } from "vitest";
import { featuredPost, posts } from "@/server/__fixtures__/blog-posts";
import type { BlogPost } from "@/data/types";
import type { BlogPostRow } from "@/server/db/schema";
import { rowToPost, postToRow } from "./mappers";

function asRow(post: BlogPost, flags: { isFeatured: boolean; isPublished: boolean }): BlogPostRow {
  return { ...postToRow(post, flags), updatedAt: new Date() } as BlogPostRow;
}

describe("blog mappers", () => {
  it("round-trips every post without losing content blocks", () => {
    for (const original of [featuredPost, ...posts]) {
      const row = asRow(original, { isFeatured: false, isPublished: true });
      const result = rowToPost(row);
      expect(result).toStrictEqual(original);
    }
  });

  it("round-trips hand-picked related-content settings", () => {
    const original: BlogPost = {
      ...featuredPost,
      coveredCountries: { auto: false, picks: ["fr", "it"] },
      morePosts: { auto: true, picks: ["a"] },
    };
    expect(rowToPost(asRow(original, { isFeatured: false, isPublished: true }))).toStrictEqual(original);
  });

  it("formats the stored date back into the display format", () => {
    const row = asRow(featuredPost, { isFeatured: true, isPublished: true });
    expect(rowToPost(row).date).toMatch(/^\d{1,2} \w{3} \d{4}$/);
  });

  it("parses the display date into an ISO date column", () => {
    const row = postToRow({ ...featuredPost, date: "28 Jun 2026" }, { isFeatured: false, isPublished: true });
    expect(row.publishedAt).toBe("2026-06-28");
  });
});
