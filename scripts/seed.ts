import "dotenv/config";
import { countries as fixtures } from "../src/server/__fixtures__/countries";
import { countryToRow } from "../src/server/countries/mappers";
import { getAllCountries } from "../src/server/countries/queries";
import { db } from "../src/server/db/client";
import { blogPosts, countries } from "../src/server/db/schema";
import { uploadCountryImages } from "./upload-images";
import { featuredPost, posts } from "../src/server/__fixtures__/blog-posts";
import { postToRow } from "../src/server/blog/mappers";

// Postgres jsonb does not preserve object key order (it's undefined by the jsonb
// spec — see https://www.postgresql.org/docs/current/datatype-json.html), so a
// value stored as `{question, answer}` can legitimately read back as
// `{answer, question}`. A plain JSON.stringify comparison is key-order-sensitive
// and would flag that as a mismatch even though the data is identical. This
// stringifies with object keys sorted (arrays keep their original order, since
// array order *is* semantically meaningful) so the comparison reflects actual
// data equality rather than incidental key ordering.
function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_key, val) => {
    if (val && typeof val === "object" && !Array.isArray(val)) {
      return Object.fromEntries(Object.entries(val).sort(([a], [b]) => a.localeCompare(b)));
    }
    return val;
  });
}

async function main() {
  // This unconditionally wipes and reinserts every country and post from the
  // frozen fixtures below — it was written for the one-time migration and
  // will silently destroy any edit made through /admin since. Confirmed
  // destructive by design, not a bug: it's meant for seeding a brand-new,
  // empty database, not for touching one that's actually in use.
  if (!process.env.ALLOW_DESTRUCTIVE_SEED) {
    throw new Error(
      "Refusing to run: this wipes and reinserts every country and post, destroying any admin edits made since the " +
        "original migration. Only run this against a fresh, empty database. Set ALLOW_DESTRUCTIVE_SEED=1 to proceed."
    );
  }

  const { landmarks, scenery } = await uploadCountryImages();

  for (const country of fixtures) {
    if (!landmarks.has(country.code)) console.warn(`no landmark image uploaded for ${country.code}`);
    if (!scenery.has(country.code)) console.warn(`no scenery image uploaded for ${country.code}`);
  }

  // displayOrder preserves the fixture array's original hand-curated sequence
  // (regional grouping, not alphabetical) — getAllCountries() sorts by this
  // column so the public site's country order doesn't change on migration.
  const rows = fixtures.map((country, index) => ({
    ...countryToRow({
      ...country,
      landmarkImageUrl: landmarks.get(country.code) ?? null,
      sceneryImageUrl: scenery.get(country.code) ?? null,
    }),
    displayOrder: index,
  }));

  // neon-http has no db.transaction() support; db.batch() is its atomic
  // alternative (one HTTP round trip via Neon's transaction API), so a failure
  // partway through can't leave the table deleted but not reinserted.
  await db.batch([db.delete(countries), db.insert(countries).values(rows)]);
  console.log(`inserted ${rows.length} countries`);

  // Verification: every country must read back identical to its fixture,
  // ignoring the image urls the seed just added.
  const stored = await getAllCountries();
  if (stored.length !== fixtures.length) {
    throw new Error(`expected ${fixtures.length} countries, database has ${stored.length}`);
  }
  for (const original of fixtures) {
    const found = stored.find((c) => c.code === original.code);
    if (!found) throw new Error(`missing country ${original.code}`);
    const content = { ...found };
    delete content.landmarkImageUrl;
    delete content.sceneryImageUrl;
    if (stableStringify(content) !== stableStringify(original)) {
      throw new Error(`country ${original.code} does not match its fixture after round-trip`);
    }
  }
  console.log("verified: all countries round-trip identically");

  await db.delete(blogPosts);
  await db.insert(blogPosts).values([
    postToRow(featuredPost, { isFeatured: true, isPublished: true }),
    ...posts.map((post) => postToRow(post, { isFeatured: false, isPublished: true })),
  ]);
  console.log(`inserted ${posts.length + 1} blog posts`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
