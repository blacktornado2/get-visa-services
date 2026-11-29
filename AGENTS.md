# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

# Project conventions

- **Mobile-first.** Base Tailwind classes are for phones; add `md:` (768px) overrides for desktop. When asked for a phone-only change, keep desktop pixel-identical by restoring the old values under `md:`. Verify at 375px and at a desktop width.
- **Phone-only differences already in place** (don't "fix" them back): country page floating facts card and hidden landmark photo, 6-item Required Documents list with "Show all", compact frosted country-card caption, home page limited to 10 country cards, moon/sun icon theme button and short "Free Consultation" CTA. Details: `docs/superpowers/specs/2026-11-29-mobile-first-pass-design.md`.
- **`.theme-toggle` sets `display` in unlayered CSS**, which beats Tailwind utilities. Hide or show it with a wrapper element, not a class on the label.
- **`CountryCard`'s root is a link with `block`** so its `aspect-[3/5]` works inside a wrapper; keep it.
- **Stale CSS in dev:** if new Tailwind classes don't apply, check `getComputedStyle` on the element; if the style is missing, stop the dev server, `rm -rf .next`, restart. It's a cache problem, not a code problem.
- **The database in `.env.local` is production.** Read freely; ask before writing. Direct DB edits only reach the static pages after a redeploy; `/admin` saves revalidate on their own.
- **Images:** country photos are stored in Vercel Blob (uploaded via `/admin`); `public/landmarks/` and `public/scenery/` are the fallbacks. See README → Country images.
- Don't commit unrelated `package-lock.json` drift from a local `npm install`.
