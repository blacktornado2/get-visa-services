# Content Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the 43 countries and the blog posts out of committed `.ts` files into Neon Postgres, with an admin area to edit them and images stored in Vercel Blob.

**Architecture:** One Next.js app. All database code lives under `src/server/` and is the only thing importing Drizzle; public pages call read functions from it, the admin area calls Server Actions that call the same modules. Country and blog pages stay statically generated — `generateStaticParams` queries Postgres at build time, and saving in admin calls `revalidatePath` to regenerate just the affected page.

**Tech Stack:** Next.js 16.2.10 (App Router), React 19, TypeScript, Drizzle ORM, Neon serverless Postgres, Zod, Vercel Blob, Vitest.

Design spec: `docs/superpowers/specs/2026-08-04-content-backend-design.md`

## Global Constraints

- **This is not the Next.js you know.** Per `AGENTS.md`, read the relevant guide under `node_modules/next/dist/docs/01-app/` before writing Server Actions, middleware, or `generateStaticParams` code. APIs differ from training data. Heed deprecation notices.
- **Never import Drizzle outside `src/server/`.** Pages and components import read functions, never the `db` object.
- **The public site must render identically after migration.** The round-trip test in Task 3 is the guard; do not weaken it.
- Existing tests must keep passing: `npm test` is 14 tests across 3 files at the start of this plan.
- Package manager is npm. Test runner is Vitest, `environment: "node"`, config in `vitest.config.ts`.
- Path alias `@/` maps to `src/`.
- Display strings stay strings: `fee` (`'₹8,500'`, `'Free'`) and `processing` (`'10–15 days'`, `'On arrival'`) are never parsed into numbers.
- Commit after every task. Conventional-commit prefixes (`feat:`, `test:`, `chore:`).

## File Structure

| Path | Responsibility |
|---|---|
| `drizzle.config.ts` | drizzle-kit config (schema path, out dir, credentials) |
| `drizzle/` | Generated SQL migrations, committed |
| `src/server/db/schema.ts` | Table definitions for `countries` and `blog_posts` |
| `src/server/db/client.ts` | Neon connection + Drizzle instance |
| `src/server/schema/country.ts` | Zod schema for country input |
| `src/server/schema/blog.ts` | Zod schema for blog post input |
| `src/server/countries/mappers.ts` | Row ↔ `Country` conversion |
| `src/server/countries/queries.ts` | `getAllCountries`, `getCountryByCode` |
| `src/server/countries/actions.ts` | `upsertCountry`, `deleteCountry` Server Actions |
| `src/server/blog/mappers.ts` | Row ↔ `BlogPost` conversion |
| `src/server/blog/queries.ts` | `getPublishedPosts`, `getPostBySlug`, `getFeaturedPost` |
| `src/server/blog/actions.ts` | `upsertPost`, `deletePost` Server Actions |
| `src/server/blob.ts` | `createUploadToken` Server Action |
| `scripts/seed.ts` | One-time migration from `.ts` files + image upload |
| `src/proxy.ts` | Password gate on `/admin/*` (Next 16 renamed `middleware` to `proxy`) |
| `src/app/admin/page.tsx` | Country and post lists |
| `src/app/admin/login/page.tsx` | Password form |
| `src/app/admin/countries/[code]/page.tsx` | Country editor |
| `src/app/admin/blog/[slug]/page.tsx` | Post editor |
| `src/components/admin/` | Form controls: field, repeatable list, image slot, block editor |

### Deviation from the spec — read this before Task 1

The spec says components are untouched because the `Country` type is unchanged. That is **wrong about images**. Today `CountryCard` builds `/landmarks/${code}.jpg` and the country page builds `/scenery/${code}.jpg` from the country code. Once images live in Blob, those paths no longer exist.

Resolution used by this plan: `Country` gains two **optional** fields, `landmarkImageUrl` and `sceneryImageUrl`. Three call sites read them with a fallback to the old path so nothing breaks mid-migration:

```ts
const src = country.landmarkImageUrl ?? `/landmarks/${country.code}.jpg`;
```

Call sites: `src/components/CountryCard.tsx:30`, `src/app/countries/[code]/page.tsx:101` (scenery), `src/app/countries/[code]/page.tsx:127` (landmark). The OG image in `generateMetadata` also references `/landmarks/${code}.jpg` and gets the same treatment.

---

### Task 1: Database schema and connection

**Files:**
- Create: `drizzle.config.ts`
- Create: `src/server/db/schema.ts`
- Create: `src/server/db/client.ts`
- Create: `src/server/db/schema.test.ts`
- Create: `.env.example`
- Modify: `package.json` (deps + scripts)
- Modify: `.gitignore` (add `.env*.local`)

**Interfaces:**
- Consumes: nothing
- Produces: `countries` and `blogPosts` Drizzle tables from `@/server/db/schema`; `db` from `@/server/db/client`; row types `CountryRow = typeof countries.$inferSelect`, `NewCountryRow = typeof countries.$inferInsert`, `BlogPostRow`, `NewBlogPostRow`

- [ ] **Step 1: Install dependencies**

```bash
npm install drizzle-orm @neondatabase/serverless zod @vercel/blob
npm install -D drizzle-kit tsx dotenv
```

- [ ] **Step 2: Add scripts to `package.json`**

Add to the `"scripts"` block:

```json
"db:generate": "drizzle-kit generate",
"db:migrate": "drizzle-kit migrate",
"db:seed": "tsx scripts/seed.ts"
```

- [ ] **Step 3: Create `.env.example` and update `.gitignore`**

`.env.example`:

```
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_xxx
ADMIN_PASSWORD=change-me
```

Append to `.gitignore`:

```
.env
.env*.local
```

- [ ] **Step 4: Write the failing schema test**

Create `src/server/db/schema.test.ts`:

```ts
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
```

- [ ] **Step 5: Run the test to verify it fails**

Run: `npx vitest run src/server/db/schema.test.ts`
Expected: FAIL — cannot resolve `./schema`

- [ ] **Step 6: Write the schema**

Create `src/server/db/schema.ts`:

```ts
import { sql } from "drizzle-orm";
import { boolean, check, date, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { Faq } from "@/data/faqs";
import type { VisaPackage } from "@/data/countries";
import type { BlogBlock } from "@/data/blog-posts";

export const countries = pgTable(
  "countries",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    flag: text("flag").notNull(),
    region: text("region").notNull(),
    type: text("type").notNull(),
    entry: text("entry").notNull(),
    processing: text("processing").notNull(),
    processingDaysEstimate: integer("processing_days_estimate").notNull(),
    fee: text("fee").notNull(),
    evisa: boolean("evisa").notNull(),
    visaCategory: text("visa_category").notNull(),
    difficulty: text("difficulty").notNull(),
    popular: boolean("popular").notNull(),
    notes: text("notes").notNull(),
    lengthOfStay: text("length_of_stay"),
    landmarkImageUrl: text("landmark_image_url"),
    sceneryImageUrl: text("scenery_image_url"),
    packages: jsonb("packages").$type<VisaPackage[]>(),
    documents: jsonb("documents").$type<string[]>(),
    faqs: jsonb("faqs").$type<Faq[]>(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("countries_region_check", sql`${t.region} in ('europe','americas','asia','middleeast','africa')`),
    check("countries_visa_category_check", sql`${t.visaCategory} in ('evisa','arrival','embassy')`),
    check("countries_difficulty_check", sql`${t.difficulty} in ('Easy','Moderate','Hard')`),
  ]
);

export const blogPosts = pgTable(
  "blog_posts",
  {
    slug: text("slug").primaryKey(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull(),
    readTime: text("read_time").notNull(),
    publishedAt: date("published_at").notNull(),
    heroImageUrl: text("hero_image_url"),
    content: jsonb("content").$type<BlogBlock[]>().notNull(),
    isPublished: boolean("is_published").notNull().default(false),
    isFeatured: boolean("is_featured").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("blog_posts_one_featured").on(t.isFeatured).where(sql`${t.isFeatured}`)]
);

export type CountryRow = typeof countries.$inferSelect;
export type NewCountryRow = typeof countries.$inferInsert;
export type BlogPostRow = typeof blogPosts.$inferSelect;
export type NewBlogPostRow = typeof blogPosts.$inferInsert;
```

- [ ] **Step 7: Run the test to verify it passes**

Run: `npx vitest run src/server/db/schema.test.ts`
Expected: PASS, 7 tests

- [ ] **Step 8: Write the client and drizzle config**

Create `src/server/db/client.ts`:

```ts
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}

export const db = drizzle(neon(process.env.DATABASE_URL), { schema });
```

Create `drizzle.config.ts`:

```ts
import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
```

- [ ] **Step 9: Generate the migration**

Run: `npm run db:generate`
Expected: a new `drizzle/0000_*.sql` containing `CREATE TABLE "countries"` and `CREATE TABLE "blog_posts"`.

Read the generated SQL and confirm it includes the three `CHECK` constraints and the `blog_posts_one_featured` unique index.

- [ ] **Step 10: Commit**

```bash
git add package.json package-lock.json drizzle.config.ts drizzle .env.example .gitignore src/server/db
git commit -m "feat: add Postgres schema for countries and blog posts"
```

---

### Task 2: Zod validation schema for countries

**Files:**
- Create: `src/server/schema/country.ts`
- Create: `src/server/schema/country.test.ts`

**Interfaces:**
- Consumes: `Country`, `VisaPackage` types from `@/data/countries`; `Faq` from `@/data/faqs`
- Produces: `countryInputSchema` (Zod object), `type CountryInput = z.infer<typeof countryInputSchema>`

- [ ] **Step 1: Write the failing test**

Create `src/server/schema/country.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { countryInputSchema } from "./country";

const valid = {
  code: "fr",
  name: "France",
  flag: "🇫🇷",
  region: "europe",
  type: "Schengen Visa",
  entry: "Single/Multiple",
  processing: "10–15 days",
  processingDaysEstimate: 15,
  fee: "₹8,500",
  evisa: false,
  visaCategory: "embassy",
  difficulty: "Moderate",
  popular: true,
  notes: "Bank statements required.",
};

describe("countryInputSchema", () => {
  it("accepts a minimal valid country", () => {
    expect(countryInputSchema.parse(valid).code).toBe("fr");
  });

  it("rejects a code that is not two lowercase letters", () => {
    expect(countryInputSchema.safeParse({ ...valid, code: "FRA" }).success).toBe(false);
    expect(countryInputSchema.safeParse({ ...valid, code: "f" }).success).toBe(false);
  });

  it("rejects an unknown region", () => {
    expect(countryInputSchema.safeParse({ ...valid, region: "antarctica" }).success).toBe(false);
  });

  it("rejects an unknown difficulty", () => {
    expect(countryInputSchema.safeParse({ ...valid, difficulty: "easy" }).success).toBe(false);
  });

  it("rejects a negative processing estimate", () => {
    expect(countryInputSchema.safeParse({ ...valid, processingDaysEstimate: -1 }).success).toBe(false);
  });

  it("accepts packages with features", () => {
    const parsed = countryInputSchema.parse({
      ...valid,
      packages: [{ name: "Standard", price: "₹3,000 + GST", features: ["A", "B"] }],
    });
    expect(parsed.packages?.[0].features).toEqual(["A", "B"]);
  });

  it("rejects a package with no name", () => {
    const result = countryInputSchema.safeParse({
      ...valid,
      packages: [{ name: "", price: "₹3,000", features: [] }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an faq missing an answer", () => {
    const result = countryInputSchema.safeParse({ ...valid, faqs: [{ question: "Q?" }] });
    expect(result.success).toBe(false);
  });

  it("accepts null image urls", () => {
    const parsed = countryInputSchema.parse({ ...valid, landmarkImageUrl: null, sceneryImageUrl: null });
    expect(parsed.landmarkImageUrl).toBeNull();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/server/schema/country.test.ts`
Expected: FAIL — cannot resolve `./country`

- [ ] **Step 3: Write the schema**

Create `src/server/schema/country.ts`:

```ts
import { z } from "zod";

export const visaPackageSchema = z.object({
  name: z.string().min(1),
  price: z.string().min(1),
  features: z.array(z.string().min(1)),
});

export const faqSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

export const countryInputSchema = z.object({
  code: z.string().regex(/^[a-z]{2}$/, "Must be a two-letter lowercase ISO code"),
  name: z.string().min(1),
  flag: z.string().min(1),
  region: z.enum(["europe", "americas", "asia", "middleeast", "africa"]),
  type: z.string().min(1),
  entry: z.string().min(1),
  processing: z.string().min(1),
  processingDaysEstimate: z.number().int().min(0),
  fee: z.string().min(1),
  evisa: z.boolean(),
  visaCategory: z.enum(["evisa", "arrival", "embassy"]),
  difficulty: z.enum(["Easy", "Moderate", "Hard"]),
  popular: z.boolean(),
  notes: z.string(),
  lengthOfStay: z.string().min(1).nullable().optional(),
  landmarkImageUrl: z.string().url().nullable().optional(),
  sceneryImageUrl: z.string().url().nullable().optional(),
  packages: z.array(visaPackageSchema).nullable().optional(),
  documents: z.array(z.string().min(1)).nullable().optional(),
  faqs: z.array(faqSchema).nullable().optional(),
});

export type CountryInput = z.infer<typeof countryInputSchema>;
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/server/schema/country.test.ts`
Expected: PASS, 9 tests

- [ ] **Step 5: Commit**

```bash
git add src/server/schema
git commit -m "feat: add zod validation schema for countries"
```

---

### Task 3: Country mappers with lossless round-trip over all 43 countries

This is the safety net for the whole migration. If it passes, the database can reproduce today's site exactly.

**Files:**
- Create: `src/server/countries/mappers.ts`
- Create: `src/server/countries/mappers.test.ts`
- Modify: `src/data/countries.ts` (add two optional fields to the `Country` type)

**Interfaces:**
- Consumes: `CountryRow`, `NewCountryRow` from `@/server/db/schema`; `Country` from `@/data/countries`
- Produces: `rowToCountry(row: CountryRow): Country`, `countryToRow(country: Country): NewCountryRow`

- [ ] **Step 1: Add the two image fields to the `Country` type**

In `src/data/countries.ts`, inside the `Country` type, after `faqs?: Faq[];` add:

```ts
  // Populated from the database after migration; components fall back to the
  // /landmarks/ and /scenery/ paths when absent.
  landmarkImageUrl?: string | null;
  sceneryImageUrl?: string | null;
```

- [ ] **Step 2: Write the failing test**

Create `src/server/countries/mappers.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { countries } from "@/data/countries";
import { rowToCountry, countryToRow } from "./mappers";
import type { CountryRow } from "@/server/db/schema";

function asRow(country: (typeof countries)[number]): CountryRow {
  return { ...countryToRow(country), updatedAt: new Date() } as CountryRow;
}

describe("country mappers", () => {
  it("round-trips every one of the real countries without loss", () => {
    expect(countries.length).toBe(43);
    for (const original of countries) {
      expect(rowToCountry(asRow(original))).toStrictEqual(original);
    }
  });

  it("omits optional keys entirely when the column is null", () => {
    const row = asRow(countries[0]);
    const result = rowToCountry({
      ...row,
      lengthOfStay: null,
      packages: null,
      documents: null,
      faqs: null,
      landmarkImageUrl: null,
      sceneryImageUrl: null,
    });
    expect("lengthOfStay" in result).toBe(false);
    expect("packages" in result).toBe(false);
    expect("documents" in result).toBe(false);
    expect("faqs" in result).toBe(false);
    expect("landmarkImageUrl" in result).toBe(false);
  });

  it("preserves image urls when present", () => {
    const row = { ...asRow(countries[0]), landmarkImageUrl: "https://blob/x.jpg", sceneryImageUrl: null };
    expect(rowToCountry(row).landmarkImageUrl).toBe("https://blob/x.jpg");
  });

  it("converts undefined optionals to null columns", () => {
    const row = countryToRow({ ...countries[0], lengthOfStay: undefined, packages: undefined });
    expect(row.lengthOfStay).toBeNull();
    expect(row.packages).toBeNull();
  });

  it("keeps fee and processing as the original display strings", () => {
    const france = countries.find((c) => c.code === "fr")!;
    const row = countryToRow(france);
    expect(row.fee).toBe(france.fee);
    expect(row.processing).toBe(france.processing);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npx vitest run src/server/countries/mappers.test.ts`
Expected: FAIL — cannot resolve `./mappers`

- [ ] **Step 4: Write the mappers**

Create `src/server/countries/mappers.ts`:

```ts
import type { Country, CountryRegion, Difficulty, VisaCategory } from "@/data/countries";
import type { CountryRow, NewCountryRow } from "@/server/db/schema";

export function rowToCountry(row: CountryRow): Country {
  return {
    name: row.name,
    flag: row.flag,
    code: row.code,
    region: row.region as CountryRegion,
    type: row.type,
    entry: row.entry,
    processing: row.processing,
    processingDaysEstimate: row.processingDaysEstimate,
    fee: row.fee,
    evisa: row.evisa,
    visaCategory: row.visaCategory as VisaCategory,
    difficulty: row.difficulty as Difficulty,
    popular: row.popular,
    notes: row.notes,
    ...(row.lengthOfStay !== null ? { lengthOfStay: row.lengthOfStay } : {}),
    ...(row.packages !== null ? { packages: row.packages } : {}),
    ...(row.documents !== null ? { documents: row.documents } : {}),
    ...(row.faqs !== null ? { faqs: row.faqs } : {}),
    ...(row.landmarkImageUrl !== null ? { landmarkImageUrl: row.landmarkImageUrl } : {}),
    ...(row.sceneryImageUrl !== null ? { sceneryImageUrl: row.sceneryImageUrl } : {}),
  };
}

export function countryToRow(country: Country): NewCountryRow {
  return {
    code: country.code,
    name: country.name,
    flag: country.flag,
    region: country.region,
    type: country.type,
    entry: country.entry,
    processing: country.processing,
    processingDaysEstimate: country.processingDaysEstimate,
    fee: country.fee,
    evisa: country.evisa,
    visaCategory: country.visaCategory,
    difficulty: country.difficulty,
    popular: country.popular,
    notes: country.notes,
    lengthOfStay: country.lengthOfStay ?? null,
    landmarkImageUrl: country.landmarkImageUrl ?? null,
    sceneryImageUrl: country.sceneryImageUrl ?? null,
    packages: country.packages ?? null,
    documents: country.documents ?? null,
    faqs: country.faqs ?? null,
  };
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx vitest run src/server/countries/mappers.test.ts`
Expected: PASS, 5 tests. The first test proves all 43 countries survive a round-trip.

- [ ] **Step 6: Run the whole suite**

Run: `npm test`
Expected: all previous tests still pass.

- [ ] **Step 7: Commit**

```bash
git add src/data/countries.ts src/server/countries
git commit -m "feat: add lossless country row mappers"
```

---

### Task 4: Country read layer

**Files:**
- Create: `src/server/countries/queries.ts`
- Create: `src/server/countries/queries.test.ts`

**Interfaces:**
- Consumes: `db`, `countries` table, `rowToCountry`
- Produces: `getAllCountries(): Promise<Country[]>`, `getCountryByCode(code: string): Promise<Country | null>`

The queries are thin, so the test mocks the `db` module and asserts the mapper is applied and ordering is requested. Real database behaviour is proven by the seed script's own verification in Task 5.

- [ ] **Step 1: Write the failing test**

Create `src/server/countries/queries.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { countries as fixtures } from "@/data/countries";
import { countryToRow } from "./mappers";

const rows = fixtures.map((c) => ({ ...countryToRow(c), updatedAt: new Date() }));

const orderBy = vi.fn(async () => rows);
const where = vi.fn(async () => rows.slice(0, 1));
const from = vi.fn(() => ({ orderBy, where }));

vi.mock("@/server/db/client", () => ({ db: { select: () => ({ from }) } }));

beforeEach(() => vi.clearAllMocks());

describe("getAllCountries", () => {
  it("returns every country as a domain object", async () => {
    const { getAllCountries } = await import("./queries");
    const result = await getAllCountries();
    expect(result).toHaveLength(43);
    expect(result[0]).toStrictEqual(fixtures[0]);
  });

  it("orders the query rather than relying on insertion order", async () => {
    const { getAllCountries } = await import("./queries");
    await getAllCountries();
    expect(orderBy).toHaveBeenCalled();
  });
});

describe("getCountryByCode", () => {
  it("returns a single country", async () => {
    const { getCountryByCode } = await import("./queries");
    expect(await getCountryByCode("fr")).toStrictEqual(fixtures[0]);
  });

  it("returns null when the code is unknown", async () => {
    where.mockResolvedValueOnce([]);
    const { getCountryByCode } = await import("./queries");
    expect(await getCountryByCode("zz")).toBeNull();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/server/countries/queries.test.ts`
Expected: FAIL — cannot resolve `./queries`

- [ ] **Step 3: Write the queries**

Create `src/server/countries/queries.ts`:

```ts
import { eq, asc } from "drizzle-orm";
import { db } from "@/server/db/client";
import { countries } from "@/server/db/schema";
import type { Country } from "@/data/countries";
import { rowToCountry } from "./mappers";

export async function getAllCountries(): Promise<Country[]> {
  const rows = await db.select().from(countries).orderBy(asc(countries.name));
  return rows.map(rowToCountry);
}

export async function getCountryByCode(code: string): Promise<Country | null> {
  const rows = await db.select().from(countries).where(eq(countries.code, code));
  return rows[0] ? rowToCountry(rows[0]) : null;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/server/countries/queries.test.ts`
Expected: PASS, 4 tests

- [ ] **Step 5: Commit**

```bash
git add src/server/countries
git commit -m "feat: add country read layer"
```

---

### Task 5: Seed script — migrate countries and images

**Files:**
- Create: `scripts/seed.ts`
- Create: `scripts/upload-images.ts`

**Interfaces:**
- Consumes: `countries` fixtures, `countryToRow`, `getAllCountries`, `db`
- Produces: an executable `npm run db:seed`; `uploadCountryImages(): Promise<Map<string, {landmark: string; scenery: string}>>`

- [ ] **Step 1: Apply the migration to the database**

Fill `.env` with a real Neon `DATABASE_URL`, then run: `npm run db:migrate`
Expected: both tables created. Verify in the Neon console or with `psql \dt`.

- [ ] **Step 2: Write the image uploader**

Create `scripts/upload-images.ts`:

```ts
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

const PUBLIC = path.join(process.cwd(), "public");

async function uploadDir(dir: string): Promise<Map<string, string>> {
  const files = await readdir(path.join(PUBLIC, dir));
  const urls = new Map<string, string>();
  for (const file of files.filter((f) => f.endsWith(".jpg"))) {
    const body = await readFile(path.join(PUBLIC, dir, file));
    const blob = await put(`${dir}/${file}`, body, { access: "public", contentType: "image/jpeg" });
    urls.set(path.basename(file, ".jpg"), blob.url);
    console.log(`uploaded ${dir}/${file}`);
  }
  return urls;
}

export async function uploadCountryImages() {
  const [landmarks, scenery] = await Promise.all([uploadDir("landmarks"), uploadDir("scenery")]);
  return { landmarks, scenery };
}
```

- [ ] **Step 3: Write the seed script with built-in verification**

Create `scripts/seed.ts`:

```ts
import "dotenv/config";
import { countries as fixtures } from "../src/data/countries";
import { countryToRow } from "../src/server/countries/mappers";
import { getAllCountries } from "../src/server/countries/queries";
import { db } from "../src/server/db/client";
import { countries } from "../src/server/db/schema";
import { uploadCountryImages } from "./upload-images";

async function main() {
  const { landmarks, scenery } = await uploadCountryImages();

  const rows = fixtures.map((country) =>
    countryToRow({
      ...country,
      landmarkImageUrl: landmarks.get(country.code) ?? null,
      sceneryImageUrl: scenery.get(country.code) ?? null,
    })
  );

  await db.delete(countries);
  await db.insert(countries).values(rows);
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
    const { landmarkImageUrl: _l, sceneryImageUrl: _s, ...content } = found;
    if (JSON.stringify(content) !== JSON.stringify(original)) {
      throw new Error(`country ${original.code} does not match its fixture after round-trip`);
    }
  }
  console.log("verified: all countries round-trip identically");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

- [ ] **Step 4: Run the seed**

Run: `npm run db:seed`
Expected: 86 upload lines, `inserted 43 countries`, then `verified: all countries round-trip identically`.

If verification throws, fix the mapper — do not weaken the check.

- [ ] **Step 5: Commit**

```bash
git add scripts
git commit -m "feat: add seed script migrating countries and images"
```

---

### Task 6: Point the public site at the database

**Files:**
- Modify: `src/app/countries/[code]/page.tsx`
- Modify: `src/app/countries/page.tsx`
- Modify: `src/app/page.tsx`
- Modify: `src/components/CountryCard.tsx:30`

**Interfaces:**
- Consumes: `getAllCountries`, `getCountryByCode`
- Produces: nothing new

- [ ] **Step 1: Read the Next docs for static params**

Read `node_modules/next/dist/docs/01-app/03-api-reference/` for `generateStaticParams` in this version before editing. Confirm whether it may be async and return a promise of params.

- [ ] **Step 2: Update the country detail page**

In `src/app/countries/[code]/page.tsx`:

Replace the import `import { countries, type Country } from "@/data/countries";` with:

```ts
import type { Country } from "@/data/countries";
import { getAllCountries, getCountryByCode } from "@/server/countries/queries";
```

Replace `generateStaticParams`:

```ts
export async function generateStaticParams() {
  const countries = await getAllCountries();
  return countries.map((c) => ({ code: c.code }));
}
```

In `generateMetadata` and `CountryPage`, replace `countries.find((c) => c.code === code)` with `await getCountryByCode(code)`.

In `generateMetadata`, replace the OG image URL with:

```ts
images: [{ url: country.sceneryImageUrl ?? `/landmarks/${country.code}.jpg`, width: 1600, height: 600 }],
```

Replace the hero image `src` (currently `/scenery/${country.code}.jpg`):

```tsx
src={country.sceneryImageUrl ?? `/scenery/${country.code}.jpg`}
```

Replace the detail panel image `src` (currently `/landmarks/${country.code}.jpg`):

```tsx
src={country.landmarkImageUrl ?? `/landmarks/${country.code}.jpg`}
```

- [ ] **Step 3: Update `CountryCard`**

In `src/components/CountryCard.tsx`, replace the `src` on line 30:

```tsx
src={country.landmarkImageUrl ?? `/landmarks/${country.code}.jpg`}
```

- [ ] **Step 4: Update the listing and home pages**

In `src/app/countries/page.tsx` and `src/app/page.tsx`, replace `import { countries } from "@/data/countries"` with a call to `getAllCountries()`.

`src/app/page.tsx` is a client component (`"use client"`) and cannot call the database directly. Convert it to a server component that fetches, then passes `popularCountries` as a prop into the existing client filtering UI:

```tsx
// src/app/page.tsx  (server component — remove "use client")
import { getAllCountries } from "@/server/countries/queries";
import { HomeContent } from "@/components/HomeContent";

export default async function HomePage() {
  const countries = await getAllCountries();
  return <HomeContent popularCountries={countries.filter((c) => c.popular)} />;
}
```

Move the entire current body of `src/app/page.tsx` into a new `src/components/HomeContent.tsx` marked `"use client"`, taking `popularCountries: Country[]` as a prop instead of computing it from the import.

- [ ] **Step 5: Verify the site renders identically**

Run: `npm run build`
Expected: build succeeds and prerenders 43 country pages.

Run: `npm run dev`, then open `/`, `/countries`, and `/countries/fr`. Confirm images load from Blob URLs and all data matches what the site showed before.

- [ ] **Step 6: Run the whole suite**

Run: `npm test`
Expected: all tests pass.

- [ ] **Step 7: Commit**

```bash
git add src/app src/components
git commit -m "feat: read countries from the database on the public site"
```

---

### Task 7: Admin password gate

**Files:**
- Create: `middleware.ts`
- Create: `src/app/admin/login/page.tsx`
- Create: `src/app/admin/login/actions.ts`
- Create: `src/app/admin/layout.tsx`

**Interfaces:**
- Consumes: `ADMIN_PASSWORD` env var
- Produces: `/admin/*` requires an `gvs_admin` cookie matching the password

- [ ] **Step 1: Read the Next middleware docs**

Read `node_modules/next/dist/docs/01-app/03-api-reference/` for `middleware` in this version. Confirm the export name, the matcher config format, and how to read cookies.

- [ ] **Step 2: Write the middleware**

Create `middleware.ts` at the repo root:

```ts
import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/admin/login")) return NextResponse.next();

  const cookie = request.cookies.get("gvs_admin")?.value;
  if (cookie && cookie === process.env.ADMIN_PASSWORD) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/admin/login";
  return NextResponse.redirect(url);
}

export const config = { matcher: "/admin/:path*" };
```

- [ ] **Step 3: Write the login action and page**

Create `src/app/admin/login/actions.ts`:

```ts
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function login(_prev: string | null, formData: FormData): Promise<string | null> {
  const password = String(formData.get("password") ?? "");
  if (password !== process.env.ADMIN_PASSWORD) return "Incorrect password";

  const store = await cookies();
  store.set("gvs_admin", password, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/admin");
}
```

Create `src/app/admin/login/page.tsx`:

```tsx
"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);

  return (
    <form action={action} className="mx-auto mt-32 max-w-sm rounded-card border border-card-border bg-surface p-8">
      <h1 className="font-display text-2xl font-bold text-foreground">GVS Admin</h1>
      <input
        name="password"
        type="password"
        placeholder="Password"
        autoFocus
        className="mt-6 w-full rounded-btn border border-card-border bg-background px-4 py-3 text-sm text-foreground"
      />
      {error && <p className="mt-2 text-xs text-difficulty-hard">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="mt-4 w-full rounded-btn bg-[linear-gradient(135deg,var(--gradient-cta-start),var(--gradient-cta-end))] py-3 text-sm font-semibold text-white disabled:opacity-60"
      >
        {pending ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}
```

- [ ] **Step 4: Keep admin out of search results**

Create `src/app/admin/layout.tsx`:

```tsx
import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-[1200px] px-8 py-10">{children}</div>;
}
```

- [ ] **Step 5: Verify manually**

Set `ADMIN_PASSWORD` in `.env`, run `npm run dev`, visit `/admin`.
Expected: redirected to `/admin/login`. Wrong password shows "Incorrect password". Correct password lands on `/admin` (404 until Task 9 — that is fine, the redirect is what matters).

- [ ] **Step 6: Commit**

```bash
git add middleware.ts src/app/admin
git commit -m "feat: password-gate the admin area"
```

---

### Task 8: Country mutations

**Files:**
- Create: `src/server/countries/actions.ts`
- Create: `src/server/countries/actions.test.ts`

**Interfaces:**
- Consumes: `countryInputSchema`, `countryToRow`, `db`, `countries`
- Produces: `upsertCountry(input: unknown): Promise<ActionResult>`, `deleteCountry(code: string): Promise<ActionResult>`, `type ActionResult = { ok: true } | { ok: false; error: string }`

- [ ] **Step 1: Write the failing test**

Create `src/server/countries/actions.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { countries as fixtures } from "@/data/countries";

const onConflictDoUpdate = vi.fn(async () => undefined);
const values = vi.fn(() => ({ onConflictDoUpdate }));
const insert = vi.fn(() => ({ values }));
const del = vi.fn(() => ({ where: vi.fn(async () => undefined) }));
const revalidatePath = vi.fn();

vi.mock("@/server/db/client", () => ({ db: { insert, delete: del } }));
vi.mock("next/cache", () => ({ revalidatePath }));

beforeEach(() => vi.clearAllMocks());

describe("upsertCountry", () => {
  it("rejects invalid input without touching the database", async () => {
    const { upsertCountry } = await import("./actions");
    const result = await upsertCountry({ code: "NOPE" });
    expect(result.ok).toBe(false);
    expect(insert).not.toHaveBeenCalled();
  });

  it("writes a valid country", async () => {
    const { upsertCountry } = await import("./actions");
    const result = await upsertCountry(fixtures.find((c) => c.code === "fr"));
    expect(result.ok).toBe(true);
    expect(onConflictDoUpdate).toHaveBeenCalled();
  });

  it("revalidates the country page, the listing and the home page", async () => {
    const { upsertCountry } = await import("./actions");
    await upsertCountry(fixtures.find((c) => c.code === "fr"));
    const paths = revalidatePath.mock.calls.map((c) => c[0]);
    expect(paths).toContain("/countries/fr");
    expect(paths).toContain("/countries");
    expect(paths).toContain("/");
  });
});

describe("deleteCountry", () => {
  it("deletes and revalidates", async () => {
    const { deleteCountry } = await import("./actions");
    const result = await deleteCountry("fr");
    expect(result.ok).toBe(true);
    expect(del).toHaveBeenCalled();
    expect(revalidatePath.mock.calls.map((c) => c[0])).toContain("/countries");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/server/countries/actions.test.ts`
Expected: FAIL — cannot resolve `./actions`

- [ ] **Step 3: Write the actions**

Create `src/server/countries/actions.ts`:

```ts
"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db/client";
import { countries } from "@/server/db/schema";
import { countryInputSchema } from "@/server/schema/country";

export type ActionResult = { ok: true } | { ok: false; error: string };

function revalidateCountry(code: string) {
  revalidatePath(`/countries/${code}`);
  revalidatePath("/countries");
  revalidatePath("/");
}

export async function upsertCountry(input: unknown): Promise<ActionResult> {
  const parsed = countryInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }

  // Named `data`, not `input` — re-declaring the parameter name here is a
  // TS2300 duplicate-identifier error, not shadowing.
  const data = parsed.data;
  const row = {
    code: data.code,
    name: data.name,
    flag: data.flag,
    region: data.region,
    type: data.type,
    entry: data.entry,
    processing: data.processing,
    processingDaysEstimate: data.processingDaysEstimate,
    fee: data.fee,
    evisa: data.evisa,
    visaCategory: data.visaCategory,
    difficulty: data.difficulty,
    popular: data.popular,
    notes: data.notes,
    lengthOfStay: data.lengthOfStay ?? null,
    landmarkImageUrl: data.landmarkImageUrl ?? null,
    sceneryImageUrl: data.sceneryImageUrl ?? null,
    packages: data.packages ?? null,
    documents: data.documents ?? null,
    faqs: data.faqs ?? null,
    updatedAt: new Date(),
  };
  await db.insert(countries).values(row).onConflictDoUpdate({ target: countries.code, set: row });

  revalidateCountry(parsed.data.code);
  return { ok: true };
}

export async function deleteCountry(code: string): Promise<ActionResult> {
  await db.delete(countries).where(eq(countries.code, code));
  revalidateCountry(code);
  return { ok: true };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/server/countries/actions.test.ts`
Expected: PASS, 4 tests

- [ ] **Step 5: Commit**

```bash
git add src/server/countries
git commit -m "feat: add country mutations with on-demand revalidation"
```

---

### Task 9: Admin index — country and post lists

**Files:**
- Create: `src/app/admin/page.tsx`

**Interfaces:**
- Consumes: `getAllCountries`
- Produces: nothing

- [ ] **Step 1: Write the page**

Create `src/app/admin/page.tsx`:

```tsx
import Link from "next/link";
import { getAllCountries } from "@/server/countries/queries";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const countries = await getAllCountries();

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-foreground">Content</h1>
      <h2 className="mt-8 font-display text-xl font-semibold text-foreground">Countries ({countries.length})</h2>
      <ul className="mt-4 divide-y divide-card-border rounded-card border border-card-border bg-surface">
        {countries.map((country) => (
          <li key={country.code}>
            <Link
              href={`/admin/countries/${country.code}`}
              className="flex items-center justify-between px-5 py-3 text-sm hover:bg-accent/5"
            >
              <span className="text-foreground">
                {country.flag} {country.name}
              </span>
              <span className="text-foreground-secondary">
                {country.fee} · {country.processing}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 2: Verify manually**

Run `npm run dev`, sign in, visit `/admin`.
Expected: 43 countries listed with fee and processing time, each linking to its editor.

- [ ] **Step 3: Commit**

```bash
git add src/app/admin/page.tsx
git commit -m "feat: add admin content index"
```

---

### Task 10: Country editor — flat fields

**Files:**
- Create: `src/app/admin/countries/[code]/page.tsx`
- Create: `src/components/admin/CountryForm.tsx`
- Create: `src/components/admin/Field.tsx`

**Interfaces:**
- Consumes: `getCountryByCode`, `upsertCountry`, `Country`
- Produces: `<CountryForm country={country} />`; `<Field label name defaultValue />`

- [ ] **Step 1: Write the shared field control**

Create `src/components/admin/Field.tsx`:

```tsx
export function Field({
  label,
  name,
  defaultValue,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue?: string | number | null;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wide text-foreground-secondary">{label}</span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue ?? ""}
        className="mt-1 w-full rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground"
      />
    </label>
  );
}

export function SelectField({
  label,
  name,
  options,
  defaultValue,
}: {
  label: string;
  name: string;
  options: readonly string[];
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wide text-foreground-secondary">{label}</span>
      <select
        name={name}
        defaultValue={defaultValue}
        className="mt-1 w-full rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CheckField({ label, name, defaultChecked }: { label: string; name: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm text-foreground">
      <input name={name} type="checkbox" defaultChecked={defaultChecked} className="h-4 w-4" />
      {label}
    </label>
  );
}
```

- [ ] **Step 2: Write the form**

Create `src/components/admin/CountryForm.tsx`:

```tsx
"use client";

import { useState } from "react";
import type { Country } from "@/data/countries";
import { upsertCountry } from "@/server/countries/actions";
import { Field, SelectField, CheckField } from "./Field";

const REGIONS = ["europe", "americas", "asia", "middleeast", "africa"] as const;
const CATEGORIES = ["evisa", "arrival", "embassy"] as const;
const DIFFICULTIES = ["Easy", "Moderate", "Hard"] as const;

export function CountryForm({ country }: { country: Country }) {
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(formData: FormData) {
    setSaving(true);
    setStatus(null);
    const result = await upsertCountry({
      code: country.code,
      name: String(formData.get("name")),
      flag: String(formData.get("flag")),
      region: String(formData.get("region")),
      type: String(formData.get("type")),
      entry: String(formData.get("entry")),
      processing: String(formData.get("processing")),
      processingDaysEstimate: Number(formData.get("processingDaysEstimate")),
      fee: String(formData.get("fee")),
      evisa: formData.get("evisa") === "on",
      visaCategory: String(formData.get("visaCategory")),
      difficulty: String(formData.get("difficulty")),
      popular: formData.get("popular") === "on",
      notes: String(formData.get("notes")),
      lengthOfStay: String(formData.get("lengthOfStay")) || null,
      landmarkImageUrl: country.landmarkImageUrl ?? null,
      sceneryImageUrl: country.sceneryImageUrl ?? null,
      packages: country.packages ?? null,
      documents: country.documents ?? null,
      faqs: country.faqs ?? null,
    });
    setSaving(false);
    setStatus(result.ok ? "Saved" : result.error);
  }

  return (
    <form action={onSubmit} className="rounded-card border border-card-border bg-surface p-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name" name="name" defaultValue={country.name} />
        <Field label="Flag emoji" name="flag" defaultValue={country.flag} />
        <SelectField label="Region" name="region" options={REGIONS} defaultValue={country.region} />
        <Field label="Visa type" name="type" defaultValue={country.type} />
        <Field label="Entry" name="entry" defaultValue={country.entry} />
        <Field label="Processing (display)" name="processing" defaultValue={country.processing} />
        <Field
          label="Processing days estimate"
          name="processingDaysEstimate"
          type="number"
          defaultValue={country.processingDaysEstimate}
        />
        <Field label="Fee (display)" name="fee" defaultValue={country.fee} />
        <SelectField label="Category" name="visaCategory" options={CATEGORIES} defaultValue={country.visaCategory} />
        <SelectField label="Difficulty" name="difficulty" options={DIFFICULTIES} defaultValue={country.difficulty} />
        <Field label="Length of stay" name="lengthOfStay" defaultValue={country.lengthOfStay} />
        <Field label="Notes" name="notes" defaultValue={country.notes} />
      </div>

      <div className="mt-4 flex gap-6">
        <CheckField label="e-Visa" name="evisa" defaultChecked={country.evisa} />
        <CheckField label="Popular" name="popular" defaultChecked={country.popular} />
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="rounded-btn bg-[linear-gradient(135deg,var(--gradient-cta-start),var(--gradient-cta-end))] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        {status && <span className="text-sm text-foreground-secondary">{status}</span>}
      </div>
    </form>
  );
}
```

- [ ] **Step 3: Write the page**

Create `src/app/admin/countries/[code]/page.tsx`:

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCountryByCode } from "@/server/countries/queries";
import { CountryForm } from "@/components/admin/CountryForm";

export const dynamic = "force-dynamic";

export default async function EditCountry({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const country = await getCountryByCode(code);
  if (!country) notFound();

  return (
    <div>
      <Link href="/admin" className="text-sm text-accent">
        ← All content
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold text-foreground">
        {country.flag} {country.name}
      </h1>
      <div className="mt-6">
        <CountryForm country={country} />
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Verify end to end**

Run `npm run dev`. Edit France's fee to `₹9,000`, save, then open `/countries/fr` in another tab.
Expected: "Saved" appears, and the public page shows ₹9,000 without a rebuild. Change it back to `₹8,500`.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin src/components/admin
git commit -m "feat: add country editor for flat fields"
```

---

### Task 11: Country editor — packages, documents and FAQs

**Files:**
- Create: `src/components/admin/RepeatableList.tsx`
- Modify: `src/components/admin/CountryForm.tsx`

**Interfaces:**
- Consumes: `VisaPackage`, `Faq`
- Produces: `<RepeatableList items onChange renderItem emptyItem label />`

- [ ] **Step 1: Write the repeatable list control**

Create `src/components/admin/RepeatableList.tsx`:

```tsx
"use client";

import type { ReactNode } from "react";

export function RepeatableList<T>({
  label,
  items,
  emptyItem,
  onChange,
  renderItem,
}: {
  label: string;
  items: T[];
  emptyItem: () => T;
  onChange: (next: T[]) => void;
  renderItem: (item: T, update: (next: T) => void) => ReactNode;
}) {
  function updateAt(index: number, next: T) {
    onChange(items.map((item, i) => (i === index ? next : item)));
  }

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-foreground-secondary">{label}</span>
        <button
          type="button"
          onClick={() => onChange([...items, emptyItem()])}
          className="text-sm font-semibold text-accent"
        >
          + Add
        </button>
      </div>
      <div className="mt-2 space-y-3">
        {items.map((item, index) => (
          <div key={index} className="rounded-btn border border-card-border p-3">
            {renderItem(item, (next) => updateAt(index, next))}
            <div className="mt-2 flex gap-3 text-xs">
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== index))}
                className="text-difficulty-hard"
              >
                Remove
              </button>
              {index > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = [...items];
                    [next[index - 1], next[index]] = [next[index], next[index - 1]];
                    onChange(next);
                  }}
                  className="text-foreground-secondary"
                >
                  Move up
                </button>
              )}
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-foreground-secondary">None yet.</p>}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Wire the three lists into `CountryForm`**

In `src/components/admin/CountryForm.tsx`, add state above `onSubmit`:

```tsx
const [packages, setPackages] = useState(country.packages ?? []);
const [documents, setDocuments] = useState(country.documents ?? []);
const [faqs, setFaqs] = useState(country.faqs ?? []);
```

Change the three lines in the `upsertCountry` payload to use that state:

```tsx
packages: packages.length ? packages : null,
documents: documents.length ? documents : null,
faqs: faqs.length ? faqs : null,
```

Insert before the submit button, importing `RepeatableList`:

```tsx
<RepeatableList
  label="Packages"
  items={packages}
  emptyItem={() => ({ name: "", price: "", features: [] })}
  onChange={setPackages}
  renderItem={(pkg, update) => (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <input
        value={pkg.name}
        onChange={(e) => update({ ...pkg, name: e.target.value })}
        placeholder="Package name"
        className="rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground"
      />
      <input
        value={pkg.price}
        onChange={(e) => update({ ...pkg, price: e.target.value })}
        placeholder="₹3,000 + GST"
        className="rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground"
      />
      <textarea
        value={pkg.features.join("\n")}
        onChange={(e) => update({ ...pkg, features: e.target.value.split("\n").filter(Boolean) })}
        rows={5}
        placeholder="One feature per line"
        className="rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground sm:col-span-2"
      />
    </div>
  )}
/>

<RepeatableList
  label="Required documents"
  items={documents}
  emptyItem={() => ""}
  onChange={setDocuments}
  renderItem={(doc, update) => (
    <input
      value={doc}
      onChange={(e) => update(e.target.value)}
      placeholder="Passport valid 6 months"
      className="w-full rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground"
    />
  )}
/>

<RepeatableList
  label="FAQs"
  items={faqs}
  emptyItem={() => ({ question: "", answer: "" })}
  onChange={setFaqs}
  renderItem={(faq, update) => (
    <div className="space-y-2">
      <input
        value={faq.question}
        onChange={(e) => update({ ...faq, question: e.target.value })}
        placeholder="Question"
        className="w-full rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground"
      />
      <textarea
        value={faq.answer}
        onChange={(e) => update({ ...faq, answer: e.target.value })}
        rows={3}
        placeholder="Answer"
        className="w-full rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground"
      />
    </div>
  )}
/>
```

- [ ] **Step 3: Verify end to end**

Run `npm run dev`. On France, change the Premium package price to `₹11,000 + GST`, add a document, save, then open `/countries/fr`.
Expected: `PackageSwitcher` shows the new price and the new document appears. Revert the change.

- [ ] **Step 4: Commit**

```bash
git add src/components/admin
git commit -m "feat: edit packages, documents and FAQs from admin"
```

---

### Task 12: Image upload

**Files:**
- Create: `src/server/blob.ts`
- Create: `src/components/admin/ImageSlot.tsx`
- Modify: `src/components/admin/CountryForm.tsx`

**Interfaces:**
- Consumes: `@vercel/blob/client`
- Produces: `<ImageSlot label value onChange prefix />`

- [ ] **Step 1: Write the upload route**

Create `src/app/api/blob/upload/route.ts`:

```ts
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(request: Request): Promise<NextResponse> {
  const store = await cookies();
  if (store.get("gvs_admin")?.value !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const body = (await request.json()) as HandleUploadBody;
  const result = await handleUpload({
    body,
    request,
    onBeforeGenerateToken: async () => ({
      allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
      maximumSizeInBytes: 5 * 1024 * 1024,
    }),
    onUploadCompleted: async () => {},
  });
  return NextResponse.json(result);
}
```

Note: this route is under `/api`, not `/admin`, so the `src/proxy.ts` matcher does not cover it — it checks the cookie itself.

- [ ] **Step 2: Write the image slot**

Create `src/components/admin/ImageSlot.tsx`:

```tsx
"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";

export function ImageSlot({
  label,
  value,
  prefix,
  onChange,
}: {
  label: string;
  value: string | null;
  prefix: string;
  onChange: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const blob = await upload(`${prefix}/${file.name}`, file, {
        access: "public",
        handleUploadUrl: "/api/blob/upload",
      });
      onChange(blob.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <span className="text-xs font-semibold uppercase tracking-wide text-foreground-secondary">{label}</span>
      {value && <img src={value} alt="" className="mt-2 h-28 w-full rounded-btn object-cover" />}
      <input
        type="file"
        accept="image/*"
        disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
        className="mt-2 w-full text-sm text-foreground-secondary"
      />
      {busy && <p className="text-xs text-foreground-secondary">Uploading…</p>}
      {error && <p className="text-xs text-difficulty-hard">{error}</p>}
    </div>
  );
}
```

- [ ] **Step 3: Wire into `CountryForm`**

Add state:

```tsx
const [landmarkUrl, setLandmarkUrl] = useState(country.landmarkImageUrl ?? null);
const [sceneryUrl, setSceneryUrl] = useState(country.sceneryImageUrl ?? null);
```

Change the payload lines to `landmarkImageUrl: landmarkUrl, sceneryImageUrl: sceneryUrl,` and add before the submit button:

```tsx
<div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
  <ImageSlot label="Card image" value={landmarkUrl} prefix="landmarks" onChange={setLandmarkUrl} />
  <ImageSlot label="Hero image" value={sceneryUrl} prefix="scenery" onChange={setSceneryUrl} />
</div>
```

- [ ] **Step 4: Verify end to end**

Run `npm run dev`, upload a new card image for one country, save, then check `/countries` shows it.

- [ ] **Step 5: Commit**

```bash
git add src/app/api src/components/admin
git commit -m "feat: upload country images to Vercel Blob from admin"
```

---

### Task 13: Blog data layer

**Files:**
- Create: `src/server/schema/blog.ts`
- Create: `src/server/blog/mappers.ts`
- Create: `src/server/blog/mappers.test.ts`
- Create: `src/server/blog/queries.ts`
- Modify: `scripts/seed.ts`

**Interfaces:**
- Consumes: `BlogPost`, `BlogBlock` from `@/data/blog-posts`; `BlogPostRow`
- Produces: `blogPostInputSchema`; `rowToPost`, `postToRow`; `getPublishedPosts()`, `getPostBySlug(slug)`, `getFeaturedPost()`

- [ ] **Step 0: Extract the shared date helpers**

`PostForm` in Task 14 is a client component and cannot import `mappers.ts` (which transitively imports Drizzle). Both need the same date conversion, so it lives in a dependency-free module.

Create `src/lib/blog-dates.ts`:

```ts
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "28 Jun 2026" -> "2026-06-28" */
export function parseDisplayDate(display: string): string {
  const [day, month, year] = display.trim().split(/\s+/);
  const index = MONTHS.indexOf(month);
  if (index < 0) throw new Error(`Unrecognised month in date: ${display}`);
  return `${year}-${String(index + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

/** "2026-06-28" -> "28 Jun 2026" */
export function formatDisplayDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`;
}
```

Create `src/lib/blog-dates.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { parseDisplayDate, formatDisplayDate } from "./blog-dates";

describe("blog dates", () => {
  it("parses a display date into an ISO date", () => {
    expect(parseDisplayDate("28 Jun 2026")).toBe("2026-06-28");
  });

  it("zero-pads single-digit days", () => {
    expect(parseDisplayDate("5 Jan 2026")).toBe("2026-01-05");
  });

  it("formats an ISO date back for display", () => {
    expect(formatDisplayDate("2026-06-28")).toBe("28 Jun 2026");
  });

  it("round-trips every month", () => {
    for (let m = 1; m <= 12; m++) {
      const iso = `2026-${String(m).padStart(2, "0")}-15`;
      expect(parseDisplayDate(formatDisplayDate(iso))).toBe(iso);
    }
  });

  it("throws on an unrecognised month", () => {
    expect(() => parseDisplayDate("28 Xyz 2026")).toThrow(/Unrecognised month/);
  });
});
```

Run: `npx vitest run src/lib/blog-dates.test.ts` — expect PASS, 5 tests.

- [ ] **Step 1: Write the zod schema**

Create `src/server/schema/blog.ts`:

```ts
import { z } from "zod";

export const blogBlockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text: z.string().min(1) }),
  z.object({ type: z.literal("heading"), text: z.string().min(1) }),
  z.object({ type: z.literal("list"), items: z.array(z.string().min(1)).min(1) }),
  z.object({ type: z.literal("image"), seed: z.string(), alt: z.string() }),
]);

export const blogPostInputSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and hyphens only"),
  title: z.string().min(1),
  excerpt: z.string().min(1),
  readTime: z.string().min(1),
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD"),
  heroImageUrl: z.string().url().nullable().optional(),
  content: z.array(blogBlockSchema).min(1),
  isPublished: z.boolean(),
  isFeatured: z.boolean(),
});

export type BlogPostInput = z.infer<typeof blogPostInputSchema>;
```

- [ ] **Step 2: Write the failing mapper test**

Create `src/server/blog/mappers.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { featuredPost, posts } from "@/data/blog-posts";
import { rowToPost, postToRow } from "./mappers";

describe("blog mappers", () => {
  it("round-trips every post without losing content blocks", () => {
    for (const original of [featuredPost, ...posts]) {
      const row = { ...postToRow(original, { isFeatured: false, isPublished: true }), updatedAt: new Date() };
      const result = rowToPost(row);
      expect(result).toStrictEqual(original);
    }
  });

  it("formats the stored date back into the display format", () => {
    const row = { ...postToRow(featuredPost, { isFeatured: true, isPublished: true }), updatedAt: new Date() };
    expect(rowToPost(row).date).toMatch(/^\d{1,2} \w{3} \d{4}$/);
  });

  it("parses the display date into an ISO date column", () => {
    const row = postToRow({ ...featuredPost, date: "28 Jun 2026" }, { isFeatured: false, isPublished: true });
    expect(row.publishedAt).toBe("2026-06-28");
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npx vitest run src/server/blog/mappers.test.ts`
Expected: FAIL — cannot resolve `./mappers`

- [ ] **Step 4: Write the mappers**

Create `src/server/blog/mappers.ts`:

```ts
import type { BlogPost } from "@/data/blog-posts";
import type { BlogPostRow, NewBlogPostRow } from "@/server/db/schema";
import { formatDisplayDate, parseDisplayDate } from "@/lib/blog-dates";

export function rowToPost(row: BlogPostRow): BlogPost {
  return {
    slug: row.slug,
    title: row.title,
    date: formatDisplayDate(row.publishedAt),
    readTime: row.readTime,
    excerpt: row.excerpt,
    imageSeed: row.heroImageUrl ?? "",
    content: row.content,
  };
}

export function postToRow(
  post: BlogPost,
  flags: { isFeatured: boolean; isPublished: boolean }
): NewBlogPostRow {
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    readTime: post.readTime,
    publishedAt: parseDisplayDate(post.date),
    // Holds whatever identifies the hero image: today a picsum seed such as
    // "schengen-travel", and a Blob URL once an image is uploaded in admin.
    // Stored verbatim so the round-trip is lossless.
    heroImageUrl: post.imageSeed,
    content: post.content,
    isPublished: flags.isPublished,
    isFeatured: flags.isFeatured,
  };
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx vitest run src/server/blog/mappers.test.ts`
Expected: PASS, 3 tests

- [ ] **Step 6: Write the queries**

Create `src/server/blog/queries.ts`:

```ts
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { blogPosts } from "@/server/db/schema";
import type { BlogPost } from "@/data/blog-posts";
import { rowToPost } from "./mappers";

export async function getPublishedPosts(): Promise<BlogPost[]> {
  const rows = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.isPublished, true))
    .orderBy(desc(blogPosts.publishedAt));
  return rows.map(rowToPost);
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  const rows = await db.select().from(blogPosts).where(eq(blogPosts.slug, slug));
  return rows[0] ? rowToPost(rows[0]) : null;
}

export async function getFeaturedPost(): Promise<BlogPost | null> {
  const rows = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.isFeatured, true), eq(blogPosts.isPublished, true)));
  return rows[0] ? rowToPost(rows[0]) : null;
}
```

- [ ] **Step 7: Extend the seed script**

In `scripts/seed.ts`, add these imports:

```ts
import { featuredPost, posts } from "../src/data/blog-posts";
import { postToRow } from "../src/server/blog/mappers";
import { blogPosts } from "../src/server/db/schema";
```

And append inside `main()` before the closing brace:

```ts
  await db.delete(blogPosts);
  await db.insert(blogPosts).values([
    postToRow(featuredPost, { isFeatured: true, isPublished: true }),
    ...posts.map((post) => postToRow(post, { isFeatured: false, isPublished: true })),
  ]);
  console.log(`inserted ${posts.length + 1} blog posts`);
```

- [ ] **Step 8: Run the seed and the suite**

Run: `npm run db:seed && npm test`
Expected: countries verify as before, posts inserted, all tests pass.

- [ ] **Step 9: Commit**

```bash
git add src/server/blog src/server/schema/blog.ts scripts/seed.ts
git commit -m "feat: add blog data layer and seed"
```

---

### Task 14: Blog pages and editor

**Files:**
- Modify: `src/app/blog/page.tsx`
- Modify: `src/app/blog/[slug]/page.tsx`
- Create: `src/server/blog/actions.ts`
- Create: `src/app/admin/blog/[slug]/page.tsx`
- Create: `src/components/admin/BlockEditor.tsx`
- Create: `src/components/admin/PostForm.tsx`
- Modify: `src/app/admin/page.tsx`

**Interfaces:**
- Consumes: `getPublishedPosts`, `getPostBySlug`, `getFeaturedPost`, `blogPostInputSchema`
- Produces: `upsertPost(input: unknown): Promise<ActionResult>`, `deletePost(slug): Promise<ActionResult>`

- [ ] **Step 1: Write the actions**

Create `src/server/blog/actions.ts`:

```ts
"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db/client";
import { blogPosts } from "@/server/db/schema";
import { blogPostInputSchema } from "@/server/schema/blog";
import type { ActionResult } from "@/server/countries/actions";

export async function upsertPost(input: unknown): Promise<ActionResult> {
  const parsed = blogPostInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }

  const row = { ...parsed.data, heroImageUrl: parsed.data.heroImageUrl ?? null, updatedAt: new Date() };
  if (row.isFeatured) {
    await db.update(blogPosts).set({ isFeatured: false }).where(eq(blogPosts.isFeatured, true));
  }
  await db.insert(blogPosts).values(row).onConflictDoUpdate({ target: blogPosts.slug, set: row });

  revalidatePath(`/blog/${row.slug}`);
  revalidatePath("/blog");
  return { ok: true };
}

export async function deletePost(slug: string): Promise<ActionResult> {
  await db.delete(blogPosts).where(eq(blogPosts.slug, slug));
  revalidatePath("/blog");
  return { ok: true };
}
```

The `isFeatured` reset before insert is required — the partial unique index from Task 1 rejects a second featured post otherwise.

- [ ] **Step 2: Switch the public blog pages to the database**

In `src/app/blog/page.tsx`, replace `import { featuredPost, posts } from "@/data/blog-posts"` with:

```ts
import { getFeaturedPost, getPublishedPosts } from "@/server/blog/queries";
```

Make the component async and fetch:

```tsx
const [featuredPost, allPosts] = await Promise.all([getFeaturedPost(), getPublishedPosts()]);
const posts = allPosts.filter((p) => p.slug !== featuredPost?.slug);
```

In `src/app/blog/[slug]/page.tsx`, replace the array lookup with `await getPostBySlug(slug)` and make `generateStaticParams` async:

```tsx
export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.map((p) => ({ slug: p.slug }));
}
```

- [ ] **Step 3: Write the block editor**

Create `src/components/admin/BlockEditor.tsx`:

```tsx
"use client";

import type { BlogBlock } from "@/data/blog-posts";
import { RepeatableList } from "./RepeatableList";

const INPUT = "w-full rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground";

export function BlockEditor({ blocks, onChange }: { blocks: BlogBlock[]; onChange: (next: BlogBlock[]) => void }) {
  return (
    <RepeatableList
      label="Content"
      items={blocks}
      emptyItem={() => ({ type: "paragraph", text: "" })}
      onChange={onChange}
      renderItem={(block, update) => (
        <div className="space-y-2">
          <select
            value={block.type}
            onChange={(e) => {
              const type = e.target.value as BlogBlock["type"];
              if (type === "list") update({ type, items: [""] });
              else if (type === "image") update({ type, seed: "", alt: "" });
              else update({ type, text: "" });
            }}
            className={INPUT}
          >
            <option value="paragraph">Paragraph</option>
            <option value="heading">Heading</option>
            <option value="list">List</option>
            <option value="image">Image</option>
          </select>

          {(block.type === "paragraph" || block.type === "heading") && (
            <textarea
              value={block.text}
              onChange={(e) => update({ ...block, text: e.target.value })}
              rows={block.type === "paragraph" ? 5 : 2}
              className={INPUT}
            />
          )}

          {block.type === "list" && (
            <textarea
              value={block.items.join("\n")}
              onChange={(e) => update({ ...block, items: e.target.value.split("\n").filter(Boolean) })}
              rows={5}
              placeholder="One item per line"
              className={INPUT}
            />
          )}

          {block.type === "image" && (
            <div className="space-y-2">
              <input
                value={block.seed}
                onChange={(e) => update({ ...block, seed: e.target.value })}
                placeholder="Image URL or seed"
                className={INPUT}
              />
              <input
                value={block.alt}
                onChange={(e) => update({ ...block, alt: e.target.value })}
                placeholder="Alt text"
                className={INPUT}
              />
            </div>
          )}
        </div>
      )}
    />
  );
}
```

- [ ] **Step 4: Write the post form and page**

Create `src/components/admin/PostForm.tsx`:

```tsx
"use client";

import { useState } from "react";
import type { BlogPost, BlogBlock } from "@/data/blog-posts";
import { upsertPost } from "@/server/blog/actions";
import { Field, CheckField } from "./Field";
import { BlockEditor } from "./BlockEditor";
import { parseDisplayDate } from "@/lib/blog-dates";

export function PostForm({ post, isFeatured }: { post: BlogPost; isFeatured: boolean }) {
  const [blocks, setBlocks] = useState<BlogBlock[]>(post.content);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(formData: FormData) {
    setSaving(true);
    setStatus(null);
    const result = await upsertPost({
      slug: post.slug,
      title: String(formData.get("title")),
      excerpt: String(formData.get("excerpt")),
      readTime: String(formData.get("readTime")),
      publishedAt: String(formData.get("publishedAt")),
      heroImageUrl: String(formData.get("heroImageUrl")) || null,
      content: blocks,
      isPublished: formData.get("isPublished") === "on",
      isFeatured: formData.get("isFeatured") === "on",
    });
    setSaving(false);
    setStatus(result.ok ? "Saved" : result.error);
  }

  return (
    <form action={onSubmit} className="rounded-card border border-card-border bg-surface p-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Title" name="title" defaultValue={post.title} />
        <Field label="Read time" name="readTime" defaultValue={post.readTime} />
        <Field label="Published date" name="publishedAt" type="date" defaultValue={parseDisplayDate(post.date)} />
        <Field label="Hero image URL" name="heroImageUrl" defaultValue={post.imageSeed.startsWith("http") ? post.imageSeed : ""} />
        <Field label="Excerpt" name="excerpt" defaultValue={post.excerpt} />
      </div>
      <div className="mt-4 flex gap-6">
        <CheckField label="Published" name="isPublished" defaultChecked />
        <CheckField label="Featured" name="isFeatured" defaultChecked={isFeatured} />
      </div>

      <BlockEditor blocks={blocks} onChange={setBlocks} />

      <div className="mt-6 flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="rounded-btn bg-[linear-gradient(135deg,var(--gradient-cta-start),var(--gradient-cta-end))] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        {status && <span className="text-sm text-foreground-secondary">{status}</span>}
      </div>
    </form>
  );
}
```

Create `src/app/admin/blog/[slug]/page.tsx`:

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPostBySlug, getFeaturedPost } from "@/server/blog/queries";
import { PostForm } from "@/components/admin/PostForm";

export const dynamic = "force-dynamic";

export default async function EditPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [post, featured] = await Promise.all([getPostBySlug(slug), getFeaturedPost()]);
  if (!post) notFound();

  return (
    <div>
      <Link href="/admin" className="text-sm text-accent">
        ← All content
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold text-foreground">{post.title}</h1>
      <div className="mt-6">
        <PostForm post={post} isFeatured={featured?.slug === post.slug} />
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Add the post list to the admin index**

In `src/app/admin/page.tsx`, import `getPublishedPosts`, fetch it alongside countries, and append after the countries list:

```tsx
<h2 className="mt-10 font-display text-xl font-semibold text-foreground">Blog posts ({posts.length})</h2>
<ul className="mt-4 divide-y divide-card-border rounded-card border border-card-border bg-surface">
  {posts.map((post) => (
    <li key={post.slug}>
      <Link href={`/admin/blog/${post.slug}`} className="flex justify-between px-5 py-3 text-sm hover:bg-accent/5">
        <span className="text-foreground">{post.title}</span>
        <span className="text-foreground-secondary">{post.date}</span>
      </Link>
    </li>
  ))}
</ul>
```

- [ ] **Step 6: Verify end to end**

Run `npm run dev`. Edit a post title, add a heading block, save, then open `/blog` and the post page.
Expected: both reflect the change without a rebuild.

- [ ] **Step 7: Run the suite and build**

Run: `npm test && npm run build`
Expected: all tests pass, build prerenders countries and posts.

- [ ] **Step 8: Commit**

```bash
git add src/app src/components src/server
git commit -m "feat: read blog from the database and add the post editor"
```

---

### Task 15: Retire the static data files

Do this only after the database has been running in production and verified. Keeping it as a separate task means the previous work can ship without this being irreversible.

**Files:**
- Delete: `src/data/countries.ts` (data only — the types move)
- Delete: `src/data/blog-posts.ts` (data only — the types move)
- Create: `src/data/types.ts`
- Modify: every file importing from those two modules
- Modify: `src/server/countries/mappers.test.ts`, `src/server/blog/mappers.test.ts`

**Interfaces:**
- Produces: `Country`, `VisaPackage`, `CountryRegion`, `VisaCategory`, `Difficulty`, `BlogPost`, `BlogBlock` from `@/data/types`

- [ ] **Step 1: Move the fixtures used by tests**

The round-trip tests in Tasks 3 and 13 import the real arrays. Move those arrays to `src/server/__fixtures__/countries.ts` and `src/server/__fixtures__/blog-posts.ts` so the tests keep their value as a regression guard against the original data. Update both test files' imports.

- [ ] **Step 2: Extract the types**

Create `src/data/types.ts` containing the `Country`, `VisaPackage`, `CountryRegion`, `VisaCategory`, `Difficulty`, `BlogPost` and `BlogBlock` type declarations copied verbatim from the two data files.

- [ ] **Step 3: Delete the data arrays and update imports**

Delete `src/data/countries.ts` and `src/data/blog-posts.ts`. Run:

```bash
grep -rn "@/data/countries\|@/data/blog-posts" src/
```

Update every hit to import types from `@/data/types` and data from the relevant `@/server/*/queries` module.

- [ ] **Step 4: Verify**

Run: `npm test && npx tsc --noEmit && npm run build`
Expected: all pass. `src/data/faqs.ts` and `src/data/testimonials.ts` remain untouched.

- [ ] **Step 5: Commit**

```bash
git add -A src/data src/server src/app src/components
git commit -m "chore: retire static country and blog data files"
```

---

## Self-Review

**Spec coverage.** Every spec section maps to a task: schema and JSONB split → Task 1; zod validation → Tasks 2 and 13; the `Country` contract and round-trip guarantee → Task 3; read layer → Tasks 4 and 13; `generateStaticParams` plus `revalidatePath` rendering → Tasks 6, 8 and 14; migration with round-trip verification → Task 5; images in Blob → Tasks 5 and 12; password gate (`src/proxy.ts`) and `noindex` → Task 7; admin routes → Tasks 9, 10, 11 and 14; retiring the `.ts` files → Task 15. The spec's "no build-time fallback" decision is honoured by Task 6 doing nothing special on query failure. The spec's claim that no components change is corrected in the File Structure section and implemented in Task 6.

**Type consistency.** `ActionResult` is defined once in Task 8 and imported by Task 14. `rowToCountry`/`countryToRow` names are used identically in Tasks 3, 4, 5 and 8. `rowToPost`/`postToRow` are consistent across Tasks 13 and 14. `RepeatableList` is created in Task 11 and reused by `BlockEditor` in Task 14. `CountryRow`, `NewCountryRow`, `BlogPostRow` and `NewBlogPostRow` are exported in Task 1 and consumed by name thereafter.

**Known ordering constraint.** Task 5 requires real `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` credentials. Tasks 1–4 are pure and need neither, so provision Neon and Blob before starting Task 5.
