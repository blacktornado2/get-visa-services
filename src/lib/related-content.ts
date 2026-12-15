import type { BlogBlock, BlogPost, Country } from "@/data/types";

// Automatic interlinking between blog posts and country pages. Everything here
// is a pure function over data the pages already load, so no schema change is
// needed: a post "covers" a country when it links to that country's page or
// mentions it by name (or part of a compound name, e.g. "Dubai" for "UAE (Dubai)").
//
// Inputs are assumed to arrive in the order their queries return them —
// posts newest first (getPublishedPosts), countries by displayOrder
// (getAllCountries) — and that order is used as the tiebreak throughout.

// How many items each section shows, automatic or hand-picked. "Visas covered"
// lists every country the post covers, so it has no limit.
export const RELATED_LIMITS = { relatedPosts: 3, similarCountries: 4, morePosts: 3 } as const;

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
export function postsForCountry(country: Country, posts: BlogPost[], limit: number = RELATED_LIMITS.relatedPosts): BlogPost[] {
  return posts.filter((post) => firstMention(postText(post), country) >= 0).slice(0, limit);
}

// Other countries in the same region, popular ones first. Topped up with
// popular countries from elsewhere when the region is small.
export function similarCountries(
  country: Country,
  countries: Country[],
  limit: number = RELATED_LIMITS.similarCountries
): Country[] {
  const others = countries.filter((c) => c.code !== country.code);
  const popularFirst = (list: Country[]) => [...list.filter((c) => c.popular), ...list.filter((c) => !c.popular)];

  const sameRegion = popularFirst(others.filter((c) => c.region === country.region));
  const elsewhere = popularFirst(others.filter((c) => c.region !== country.region));
  return [...sameRegion, ...elsewhere].slice(0, limit);
}

// Other posts to read next: ones covering the same countries first, then the newest.
export function morePosts(
  post: BlogPost,
  posts: BlogPost[],
  countries: Country[],
  limit: number = RELATED_LIMITS.morePosts
): BlogPost[] {
  const covered = new Set(countriesInPost(post, countries).map((c) => c.code));
  const others = posts.filter((p) => p.slug !== post.slug);
  const overlaps = (p: BlogPost) =>
    covered.size > 0 && countriesInPost(p, countries).some((c) => covered.has(c.code));
  return [...others.filter(overlaps), ...others.filter((p) => !overlaps(p))].slice(0, limit);
}

// ---- What each section actually shows: the automatic pick, or the admin's
// hand-picked list (in the order picked) when the section is set to manual.
// Manual with nothing picked shows nothing, which hides the section. Picks
// that no longer exist (a deleted post or country) are skipped.

function pickByKey<T>(items: T[], key: (item: T) => string, picks: string[], limit?: number): T[] {
  const byKey = new Map(items.map((item) => [key(item), item]));
  const found = picks.map((k) => byKey.get(k)).filter((item): item is T => item !== undefined);
  return limit === undefined ? found : found.slice(0, limit);
}

export function relatedPostsFor(country: Country, posts: BlogPost[]): BlogPost[] {
  const setting = country.relatedPosts;
  return setting && !setting.auto
    ? pickByKey(posts, (p) => p.slug, setting.picks, RELATED_LIMITS.relatedPosts)
    : postsForCountry(country, posts);
}

export function similarCountriesFor(country: Country, countries: Country[]): Country[] {
  const setting = country.similarCountries;
  return setting && !setting.auto
    ? pickByKey(
        countries.filter((c) => c.code !== country.code),
        (c) => c.code,
        setting.picks,
        RELATED_LIMITS.similarCountries
      )
    : similarCountries(country, countries);
}

export function coveredCountriesFor(post: BlogPost, countries: Country[]): Country[] {
  const setting = post.coveredCountries;
  return setting && !setting.auto ? pickByKey(countries, (c) => c.code, setting.picks) : countriesInPost(post, countries);
}

export function morePostsFor(post: BlogPost, posts: BlogPost[], countries: Country[]): BlogPost[] {
  const setting = post.morePosts;
  return setting && !setting.auto
    ? pickByKey(
        posts.filter((p) => p.slug !== post.slug),
        (p) => p.slug,
        setting.picks,
        RELATED_LIMITS.morePosts
      )
    : morePosts(post, posts, countries);
}
