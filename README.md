# GVS — Get Visa Services

Marketing site for GVS, a tourist-visa consultancy for Indian travellers. Live at
[getvisaservices.in](https://www.getvisaservices.in), deployed on Vercel from `main`.

**Stack:** Next.js 16 (App Router; read `AGENTS.md` before writing code — APIs differ
from older versions), React 19, Tailwind CSS v4, Postgres on Neon via Drizzle ORM,
images in Vercel Blob, Vitest.

## Local setup

```bash
npm install
```

The site reads all countries and blog posts from Postgres, so it needs a database URL
before `npm run dev` will render anything.

1. Create `.env.local` (gitignored) with the variables listed in `.env.example`.
2. `DATABASE_URL` — copy the connection string from the Neon console
   (project → **Connect** → pooled connection string). Vercel marks it as a Secret, so
   neither the dashboard nor `vercel env pull` will show its value; a pull writes
   `"[SENSITIVE]"` placeholders that you must replace by hand.
3. `ADMIN_PASSWORD` and `BLOB_READ_WRITE_TOKEN` are only needed to log in to `/admin`
   locally and to upload images. The public pages work without them.

> **The URL in `.env.local` is the live production database.** Viewing pages is
> read-only, but anything saved through `/admin` locally changes the real site.

```bash
npm run dev      # http://localhost:3000
npm test         # Vitest unit tests
npm run lint
```

The database scripts (`db:generate`, `db:migrate`, `db:seed`) load `.env`, not
`.env.local`. `db:seed` re-imports the fixtures in `src/server/__fixtures__/` and
re-uploads images — don't point it at production casually.

## Where things live

| Path | What |
| --- | --- |
| `src/app/` | Pages: home, countries, country detail, blog, about, contact, services, privacy, terms |
| `src/app/admin/` | Password-protected editor for countries and blog posts (`/admin`) |
| `src/proxy.ts` | Guards `/admin/*` with the `ADMIN_PASSWORD` cookie (Next 16's replacement for middleware) |
| `src/server/` | The only code that touches Postgres: queries, Server Actions, zod schemas, mappers |
| `src/components/` | Shared UI (`CountryCard`, `FilterBar`, `Nav`, `ThemeToggle`, `DocumentList`, …) |
| `drizzle/` | SQL migrations |
| `public/landmarks/`, `public/scenery/` | Fallback copies of country photos (see below) |
| `docs/superpowers/` | Dated design specs and implementation plans |

## Country images

Each country has a portrait **landmark** photo (480×800, used on cards and the country
page) and a wide **scenery** photo (country page hero). The database stores their URLs in
`landmark_image_url` / `scenery_image_url`; most point to Vercel Blob. When a URL is
empty the site falls back to `/landmarks/{code}.jpg` and `/scenery/{code}.jpg` in
`public/`.

Hungary's landmark photo is the exception: it lives in `public/landmarks/hu.jpg`
(Wikimedia Commons, public domain) and its row points to that path, because Blob uploads
need a token that isn't available locally. New images normally go in through `/admin`.

## Publishing content changes

Pages are statically generated. Saving in `/admin` revalidates the affected pages, so
changes appear right away. **Editing the database directly does not** — those changes
show up after the next deploy (push to `main`).

## Contact form emails

Each submission of the form on `/contact` is emailed to `mktg.getvisaservices@gmail.com` through [Resend](https://resend.com), with the visitor's address as Reply-To. Set `RESEND_API_KEY` in Vercel (and in `.env` to try it locally), then redeploy. Without the key the form shows an error asking people to call or WhatsApp.

Until a domain is verified in Resend, mail comes from `onboarding@resend.dev`, and Resend only delivers it to the email the Resend account was created with, so sign up with `mktg.getvisaservices@gmail.com`. After verifying a domain, set `CONTACT_FROM_EMAIL` (e.g. `GVS Website <enquiries@yourdomain>`). `CONTACT_TO_EMAIL` changes the recipient.

## Mobile-first

Write styles for phones first and add `md:` (768px) overrides for desktop. Several
components deliberately differ on phones — see
`docs/superpowers/specs/2026-11-29-mobile-first-pass-design.md`. Check both a phone width
(375px) and a desktop width when changing layout.

## Troubleshooting

- **New Tailwind classes have no effect locally** (e.g. a new `md:inline` does nothing):
  the dev server's cache is stale. Stop it, `rm -rf .next`, and start it again.
- **`git` fails with an Xcode license error on macOS:** run
  `sudo xcodebuild -license accept`, or switch to the Command Line Tools with
  `sudo xcode-select -s /Library/Developer/CommandLineTools`.
