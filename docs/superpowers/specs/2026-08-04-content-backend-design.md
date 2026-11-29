# GVS Content Backend — Design

## Overview

The GVS marketing site renders entirely from TypeScript files committed to the repo. Changing a visa fee, a processing time, or a landmark photo requires a code edit, a commit, and a deploy. This spec covers moving **countries** and **blog posts** into Postgres, adding a small admin area to edit them, and having the public site read from the database while keeping its current static-rendering performance.

The 2026-07-05 rebuild spec listed "real backend/CRM wiring for forms" as out of scope. That is still out of scope here — see [Deferred work](#deferred-work).

## Goals

- Countries and blog posts editable through a browser, no deploy required.
- Images uploadable, replacing the manual `public/` workflow.
- The public site renders byte-identically to today after migration.
- No regression in page performance.

## Non-goals

- Lead capture, applications, document collection, customer portals, payments, WhatsApp/email notifications. All explicitly deferred.
- Editing FAQs (`src/data/faqs.ts`) or testimonials (`src/data/testimonials.ts`). They stay in code.
- Multi-user accounts, roles, permissions, or audit logging. One person uses this.
- Scheduled/background jobs of any kind.

## Decisions

| Question | Decision |
|---|---|
| What is being built | Content storage + editor only |
| Which content | Countries and blog posts; FAQs and testimonials stay in code |
| Build or buy the editor | Build — Postgres plus a hand-written admin area |
| Where it runs | Inside this Next.js repo; no separate service |
| Database | Neon Postgres via Drizzle ORM |
| Image storage | Vercel Blob |
| Auth | Single shared password in an env var, checked in middleware |
| Users | One person |
| Background work | None |

## Architecture

One Next.js app, as today. Two additions:

- `src/server/` — the only code that touches Postgres. Public pages call read functions from it; the admin area calls Server Actions that call the same modules.
- `src/app/admin/` — the editor, covered by middleware.

**Data-access boundary.** Public read functions and admin mutations share one set of modules, so validation cannot be bypassed by adding a caller. Nothing outside `src/server/` imports Drizzle.

**The `Country` type is the contract.** `src/server/countries.ts` returns objects matching the `Country` type that `src/data/countries.ts` exports today. `CountryCard`, `CountriesExplorer`, `PackageSwitcher`, `country-filters.ts`, and the country detail page are unchanged — the migration swaps one import. The same holds for `BlogPost`.

## Rendering

Country and blog pages stay statically generated. `generateStaticParams` queries Postgres at build time instead of importing an array. Pages are prerendered and CDN-served exactly as now.

Freshness comes from on-demand revalidation: after a successful save, the Server Action calls `revalidatePath()` for the affected route(s) — the country page, `/countries`, and `/` if the country is popular. The edited page regenerates within about a second. No ISR timer and no cron.

## Data model

### `countries`

```sql
code                      text PRIMARY KEY   -- ISO alpha-2, e.g. 'fr'
name                      text NOT NULL
flag                      text NOT NULL      -- emoji
region                    text NOT NULL      -- europe|americas|asia|middleeast|africa
type                      text NOT NULL      -- 'Schengen Visa'
entry                     text NOT NULL      -- 'Single/Multiple'
processing                text NOT NULL      -- display string, '10–15 days'
processing_days_estimate  integer NOT NULL
fee                       text NOT NULL      -- display string, '₹8,500'
evisa                     boolean NOT NULL
visa_category             text NOT NULL      -- evisa|arrival|embassy
difficulty                text NOT NULL      -- Easy|Moderate|Hard
popular                   boolean NOT NULL
notes                     text NOT NULL
length_of_stay            text NULL
landmark_image_url        text NULL
scenery_image_url         text NULL
packages                  jsonb NULL         -- [{name, price, features: string[]}]
documents                 jsonb NULL         -- string[]
faqs                      jsonb NULL         -- [{question, answer}]
updated_at                timestamptz NOT NULL DEFAULT now()
```

Check constraints on the four enum-valued columns (`region`, `visa_category`, `difficulty`, plus `entry` is free text and unconstrained).

**No indexes beyond the primary key.** At 43 rows a sequential scan is faster than an index lookup, and filtering happens in the app anyway once the full set is loaded. Adding them would be cargo-culted cost with no benefit. Revisit if the table ever reaches thousands of rows.

**Why the column/JSONB split.** `region`, `visa_category`, `difficulty`, `popular`, and `processing_days_estimate` are the exact fields `src/lib/country-filters.ts` filters on, so they are real columns with constraints and indexes. `packages`, `documents`, and `faqs` are only ever read and written as a whole alongside their country and are never filtered or sorted on; modelling them as three join tables would add joins and explicit ordering columns for no benefit.

**Why `fee` and `processing` stay strings.** They are display values today (`'₹8,500'`, `'Free'`, `'On arrival'`, `'10–15 days'`). Storing them as-is guarantees identical rendering. The cost is that countries cannot be sorted numerically by price; nothing currently does. Numeric columns can be added alongside later without changing the display strings.

### `blog_posts`

```sql
slug            text PRIMARY KEY
title           text NOT NULL
excerpt         text NOT NULL
read_time       text NOT NULL      -- '9 min read'
published_at    date NOT NULL      -- was the display string '28 Jun 2026'
hero_image_url  text NULL          -- replaces imageSeed
content         jsonb NOT NULL     -- BlogBlock[]
is_published    boolean NOT NULL DEFAULT false
is_featured     boolean NOT NULL DEFAULT false
updated_at      timestamptz NOT NULL DEFAULT now()
```

`content` holds the existing `BlogBlock` union — `paragraph`, `heading`, `list`, and `image` are the four variants in use. `is_featured` replaces the separately-exported `featuredPost`; exactly one row may have it set, enforced by a partial unique index. `is_published` gives drafts for free.

`published_at` becomes a real date and is formatted at render time, so posts can be ordered chronologically rather than by array position.

## API surface

Every admin operation is a Server Action. There are no public REST endpoints, so there is no public surface to rate-limit, version, or secure beyond the middleware.

**Admin mutations** (`src/server/actions/`):

```
listCountries()            getCountry(code)     upsertCountry(code, data)   deleteCountry(code)
listPosts()                getPost(slug)        upsertPost(slug, data)      deletePost(slug)
createUploadToken(kind)
```

**Public reads** (`src/server/`), called from server components:

```
getAllCountries()   getCountryByCode(code)   getPublishedPosts()   getPostBySlug(slug)   getFeaturedPost()
```

`createUploadToken` is a Server Action like the rest; it returns a short-lived Vercel Blob client token. The browser then uploads directly to Blob over HTTP, so file bytes never pass through the app. The resulting URL is submitted with the rest of the form on save.

**Validation.** One zod schema per entity in `src/server/schema/`, imported by both the admin form and the Server Action, so the form cannot submit a payload the action would reject. Enum fields derive their values from the same union types the app already uses.

## Admin area

| Route | Purpose |
|---|---|
| `/admin` | Two lists: 43 countries (searchable) and all blog posts |
| `/admin/countries/[code]` | Edit one country |
| `/admin/blog/[slug]` | Edit one post |

The country form has the flat fields, then repeatable editors for packages (name, price, feature list), documents (string list), and FAQs (question/answer pairs), plus two image slots with upload and preview. The post form has the flat fields plus a block editor supporting add, remove, and reorder across the four block types.

Saving runs the Server Action, which validates, writes, revalidates the affected paths, and returns a result the form surfaces inline.

> **Later change (2026-11-29):** Hungary's landmark photo is served from `public/landmarks/hu.jpg` rather than Blob; see `2026-11-29-mobile-first-pass-design.md`.

Replacing an image deletes the previous blob after the row is successfully updated, so a failed save never orphans the image still in use.

## Auth

`middleware.ts` matches `/admin/:path*` and compares a cookie against `ADMIN_PASSWORD` from the environment, redirecting to a single password form when absent. No user table, no sessions table, no reset flow. `/admin` is `noindex`.

This is deliberately minimal because one person uses it. It is not a foundation for multi-user access; adding a second user means replacing it, not extending it.

## Migration

A one-time script, run once against production:

1. Import `src/data/countries.ts` and `src/data/blog-posts.ts` directly.
2. Upload the 86 images in `public/landmarks/` and `public/scenery/` to Blob; collect URLs.
3. Insert all rows.
4. **Verify by round-trip:** read every country back through `getAllCountries()` and assert deep equality against the original TS objects. Same for posts. Any mismatch fails the migration.

The `.ts` data files stay in git until the database is confirmed working in production, then are deleted in a follow-up commit. `faqs.ts` and `testimonials.ts` remain permanently.

## Testing

- **Round-trip assertion** as a permanent test: every country and post read from the database deep-equals its original fixture. This is the main guard that the site still renders identically.
- **Zod schema tests** for rejection cases: bad enum values, missing required fields, malformed package/block arrays.
- **Mapper tests** for row → `Country` / `BlogPost`, including null `length_of_stay`, absent `packages`/`documents`/`faqs`, and missing image URLs.
- The existing 14 Vitest tests must continue to pass untouched.
- Integration tests run against a Neon branch or a local Postgres.

## Risks

**The build now depends on the database.** `generateStaticParams` queries Postgres at build time, so a deploy fails if Neon is unreachable rather than shipping stale content.

**Decision: no build-time fallback.** A failed deploy is a visible, fixable problem; silently shipping stale content because a query failed is not, and it would be discovered only when someone notices a wrong price on the live site. Neon scaling to zero delays the first query by roughly half a second rather than failing it, so cold starts are a latency concern, not a correctness one. If deploy flakiness becomes real in practice, the fallback is a small change to one function — but it is not built up front.

**A single shared password protects commercial content.** Accepted deliberately given a single user. If the password leaks, anyone can edit live visa prices.

**Blob storage is a second system that can fail independently.** A working database with unreachable Blob means pages render without images. Images are not critical-path for the information on the page.

## Deferred work

Discussed and explicitly out of scope, in the order they would be built if picked up later:

1. **Lead capture.** `ContactForm` currently validates, shows a success message, and discards the submission — no network call is made. Every enquiry submitted to date has been lost. This is the highest-value deferred item and the smallest to build.
2. **Applications and documents.** Application records, applicants, document upload, status tracking, customer access by signed expiring link (no customer accounts).
3. **WhatsApp notifications.** Requires Meta business verification and message-template approval, typically 1–3 weeks lead time.
4. **Payments.** Razorpay, for the ₹3,000 / ₹10,000 packages.

Items 2 and 3 would need the security work this spec omits: encryption of passport data, access control, audit logging, and DPDP retention rules.
