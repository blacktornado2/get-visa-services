import type { BlogBlock, BlogPost, Country } from "@/data/types";

// Automatic interlinking between blog posts and country pages. Everything here
// is a pure function over data the pages already load, so no schema change is
// needed: a post "covers" a country when it links to that country's page or
// mentions it by name (or part of a compound name, e.g. "Dubai" for "UAE (Dubai)").
//
// Inputs are assumed to arrive in the order their queries return them —
// posts newest first (getPublishedPosts), countries by displayOrder
// (getAllCountries) — and that order is used as the tiebreak throughout.

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function blockText(block: BlogBlock): string {
  switch (block.type) {
    case "paragraph":
    case "heading":
      return block.text;
    case "list":
      return block.items.join("\n");
    case "link":
      return `${block.text} ${block.href}`;
    case "image":
      return block.alt;
  }
}

function postText(post: BlogPost): string {
  return [post.title, post.excerpt, ...post.content.map(blockText)].join("\n");
}

// Compound names are also matched by their parts: "UAE (Dubai)" by "UAE" and
// "Dubai", "Bali / Indonesia" by "Bali" and "Indonesia".
function nameVariants(name: string): string[] {
  const outer = name.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  const inner = [...name.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]);
  const parts = [outer, ...inner].flatMap((part) => part.split("/")).map((part) => part.trim());
  return [...new Set([name, ...parts])].filter(Boolean);
}

// Position of the first link to /countries/<code> or whole-word, case-
// insensitive mention of the country's name; -1 when the post never does.
function firstMention(text: string, country: Country): number {
  const linkMatch = new RegExp(`/countries/${escapeRegExp(country.code)}(?![\\w-])`).exec(text);
  const namePattern = nameVariants(country.name).map(escapeRegExp).join("|");
  const nameMatch = new RegExp(`(?<![\\w-])(?:${namePattern})(?![\\w-])`, "i").exec(text);
  const positions = [linkMatch?.index, nameMatch?.index].filter((i): i is number => i !== undefined);
  return positions.length > 0 ? Math.min(...positions) : -1;
}

// Countries a post covers, in the order the post first brings them up.
export function countriesInPost(post: BlogPost, countries: Country[]): Country[] {
  const text = postText(post);
  return countries
    .map((country) => ({ country, at: firstMention(text, country) }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => a.at - b.at)
    .map(({ country }) => country);
}

// Posts that cover a country, newest first.
export function postsForCountry(country: Country, posts: BlogPost[], limit = 3): BlogPost[] {
  return posts.filter((post) => firstMention(postText(post), country) >= 0).slice(0, limit);
}

// Other countries in the same region, popular ones first. Topped up with
// popular countries from elsewhere when the region is small.
export function similarCountries(country: Country, countries: Country[], limit = 4): Country[] {
  const others = countries.filter((c) => c.code !== country.code);
  const popularFirst = (list: Country[]) => [...list.filter((c) => c.popular), ...list.filter((c) => !c.popular)];

  const sameRegion = popularFirst(others.filter((c) => c.region === country.region));
  const elsewhere = popularFirst(others.filter((c) => c.region !== country.region));
  return [...sameRegion, ...elsewhere].slice(0, limit);
}

// Other posts to read next: ones covering the same countries first, then the newest.
export function morePosts(post: BlogPost, posts: BlogPost[], countries: Country[], limit = 3): BlogPost[] {
  const covered = new Set(countriesInPost(post, countries).map((c) => c.code));
  const others = posts.filter((p) => p.slug !== post.slug);
  const overlaps = (p: BlogPost) =>
    covered.size > 0 && countriesInPost(p, countries).some((c) => covered.has(c.code));
  return [...others.filter(overlaps), ...others.filter((p) => !overlaps(p))].slice(0, limit);
}
