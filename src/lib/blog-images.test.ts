import { describe, it, expect } from "vitest";
import { blogImageUrl } from "./blog-images";

describe("blogImageUrl", () => {
  it("builds a picsum URL from a legacy seed string", () => {
    expect(blogImageUrl("schengen-travel", 800, 500)).toBe("https://picsum.photos/seed/schengen-travel/800/500");
  });

  it("passes a real URL through unchanged", () => {
    expect(blogImageUrl("https://example.com/photo.jpg", 800, 500)).toBe("https://example.com/photo.jpg");
  });

  it("treats an http (non-https) URL as a real URL too", () => {
    expect(blogImageUrl("http://example.com/photo.jpg", 800, 500)).toBe("http://example.com/photo.jpg");
  });
});
