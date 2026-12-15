import { describe, it, expect } from "vitest";
import type { BlogBlock, BlogPost, Country } from "@/data/types";
import {
  countriesInPost,
  coveredCountriesFor,
  morePosts,
  morePostsFor,
  postsForCountry,
  relatedPostsFor,
  similarCountries,
  similarCountriesFor,
} from "./related-content";

function country(code: string, name: string, region: Country["region"], popular = false): Country {
  return {
    code,
    name,
    region,
    popular,
    flag: "",
    type: "Tourist Visa",
    entry: "Single",
    processing: "15 days",
    processingDaysEstimate: 15,
    fee: "₹1,000",
    evisa: false,
    visaCategory: "embassy",
    difficulty: "Moderate",
    notes: "",
  };
}

function post(slug: string, title: string, content: BlogBlock[] = []): BlogPost {
  return { slug, title, content, date: "1 Jan 2026", readTime: "5 min read", excerpt: "", imageSeed: slug };
}

const fr = country("fr", "France", "europe", true);
const de = country("de", "Germany", "europe", true);
const es = country("es", "Spain", "europe");
const nl = country("nl", "Netherlands", "europe");
const us = country("us", "United States", "americas", true);
const ca = country("ca", "Canada", "americas");
const jp = country("jp", "Japan", "asia", true);
const all = [fr, de, es, nl, us, ca, jp];

describe("countriesInPost", () => {
  it("finds countries by name, ignoring case, in order of first mention", () => {
    const p = post("p", "Visiting GERMANY", [{ type: "paragraph", text: "Then on to france and Japan." }]);
    expect(countriesInPost(p, all).map((c) => c.code)).toEqual(["de", "fr", "jp"]);
  });

  it("finds countries linked by /countries/<code>, even without the name", () => {
    const p = post("p", "Tips", [{ type: "paragraph", text: "Read our [B-2 guide](/countries/us) first." }]);
    expect(countriesInPost(p, all).map((c) => c.code)).toEqual(["us"]);
  });

  it("finds countries in list items and link blocks", () => {
    const p = post("p", "Tips", [
      { type: "list", items: ["Book Spain early"] },
      { type: "link", text: "Apply", href: "/countries/ca", newTab: false },
    ]);
    expect(countriesInPost(p, all).map((c) => c.code)).toEqual(["es", "ca"]);
  });

  it("matches each part of a bracketed name", () => {
    const uae = country("ae", "UAE (Dubai)", "middleeast");
    expect(countriesInPost(post("p", "Dubai on a budget"), [uae])).toEqual([uae]);
    expect(countriesInPost(post("p", "Working in the UAE"), [uae])).toEqual([uae]);
  });

  it("matches each part of a slash-separated name", () => {
    const id = country("id", "Bali / Indonesia", "asia");
    expect(countriesInPost(post("p", "Indonesia e-VOA"), [id])).toEqual([id]);
    expect(countriesInPost(post("p", "Ten days in Bali"), [id])).toEqual([id]);
  });

  it("only matches whole words and whole country codes", () => {
    const p = post("p", "Frances and Japanese food", [{ type: "paragraph", text: "See /countries/usa-stuff" }]);
    expect(countriesInPost(p, all)).toEqual([]);
  });
});

describe("postsForCountry", () => {
  const posts = [
    post("a", "France in spring"),
    post("b", "Japan guide"),
    post("c", "Paris", [{ type: "paragraph", text: "[link](/countries/fr)" }]),
    post("d", "France again"),
    post("e", "France once more"),
  ];

  it("returns covering posts in input (newest-first) order, up to the limit", () => {
    expect(postsForCountry(fr, posts).map((p) => p.slug)).toEqual(["a", "c", "d"]);
  });

  it("returns nothing when no post covers the country", () => {
    expect(postsForCountry(nl, posts)).toEqual([]);
  });
});

describe("similarCountries", () => {
  it("returns same-region countries, popular first, excluding itself", () => {
    expect(similarCountries(es, all, 3).map((c) => c.code)).toEqual(["fr", "de", "nl"]);
  });

  it("tops up with popular countries from other regions", () => {
    expect(similarCountries(jp, all, 3).map((c) => c.code)).toEqual(["fr", "de", "us"]);
  });
});

describe("morePosts", () => {
  const current = post("current", "France visa tips");
  const posts = [
    post("new-japan", "Japan guide"),
    current,
    post("old-france", "France in winter"),
    post("older-us", "United States B-2"),
  ];

  it("puts posts about the same countries first, then the newest, excluding the current post", () => {
    expect(morePosts(current, posts, all).map((p) => p.slug)).toEqual(["old-france", "new-japan", "older-us"]);
  });

  it("falls back to newest first when the post covers no country", () => {
    const generic = post("generic", "Packing tips");
    expect(morePosts(generic, posts, all, 2).map((p) => p.slug)).toEqual(["new-japan", "current"]);
  });
});

describe("manual vs automatic settings", () => {
  const posts = [post("a", "France one"), post("b", "Japan"), post("c", "France two"), post("d", "Spain"), post("e", "x")];
  const manual = (picks: string[]) => ({ auto: false, picks });

  it("uses the automatic result when there is no setting or it is automatic", () => {
    expect(relatedPostsFor(fr, posts).map((p) => p.slug)).toEqual(["a", "c"]);
    expect(relatedPostsFor({ ...fr, relatedPosts: { auto: true, picks: ["b"] } }, posts).map((p) => p.slug)).toEqual([
      "a",
      "c",
    ]);
  });

  it("uses hand-picked posts in the order picked, capped at the section's limit", () => {
    const country = { ...fr, relatedPosts: manual(["d", "b", "e", "a"]) };
    expect(relatedPostsFor(country, posts).map((p) => p.slug)).toEqual(["d", "b", "e"]);
  });

  it("returns nothing for manual with no picks, which hides the section", () => {
    expect(relatedPostsFor({ ...fr, relatedPosts: manual([]) }, posts)).toEqual([]);
    expect(coveredCountriesFor({ ...posts[0], coveredCountries: manual([]) }, all)).toEqual([]);
  });

  it("skips picks that no longer exist and never lists the page itself", () => {
    expect(similarCountriesFor({ ...es, similarCountries: manual(["xx", "es", "jp"]) }, all).map((c) => c.code)).toEqual([
      "jp",
    ]);
    expect(morePostsFor({ ...posts[0], morePosts: manual(["a", "gone", "d"]) }, posts, all).map((p) => p.slug)).toEqual([
      "d",
    ]);
  });

  it("lists every hand-picked covered country, with no limit", () => {
    const p = { ...posts[1], coveredCountries: manual(["us", "ca", "fr", "de", "es", "nl"]) };
    expect(coveredCountriesFor(p, all).map((c) => c.code)).toEqual(["us", "ca", "fr", "de", "es", "nl"]);
  });
});
