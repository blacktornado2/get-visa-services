import { describe, expect, it } from "vitest";
import { WORDPRESS_REDIRECTS } from "./wordpress-redirects";

describe("WORDPRESS_REDIRECTS", () => {
  it("has no duplicate sources", () => {
    const sources = WORDPRESS_REDIRECTS.map(([source]) => source);
    expect(new Set(sources).size).toBe(sources.length);
  });

  it("writes paths with a leading slash and no trailing slash", () => {
    for (const [source, destination] of WORDPRESS_REDIRECTS) {
      for (const path of [source, destination]) {
        expect(path.startsWith("/"), path).toBe(true);
        expect(path.length === 1 || !path.endsWith("/"), path).toBe(true);
      }
    }
  });

  it("never redirects a path to itself", () => {
    for (const [source, destination] of WORDPRESS_REDIRECTS) {
      expect(destination, source).not.toBe(source);
    }
  });
});
