# Mobile-first pass — Design

**Date:** 2026-11-29
**Status:** Shipped (commits `074dbf4`, `77898bf`, `48e4622`, `848e210`)

## Goal

Make the site mobile-first. On phones the pages were long and crowded: two photos on
the country page, an 18-row documents list, a navbar that wrapped its CTA onto two lines,
country cards whose frosted panel hid most of the photo, and 29 cards on the home page.

## Rule

Base styles target phones; `md:` (≥768px) restores the desktop design. Every change below
is phone-only unless marked otherwise, and desktop rendering is unchanged.

## Changes

### Country page (`src/app/countries/[code]/page.tsx`)

- **One photo.** The portrait landmark photo beside the facts is hidden on phones. The
  wide scenery hero stays, taller (`pt-[88px] pb-[120px]`), with a smaller title.
- **Floating facts card.** The facts list becomes a white card with a shadow that
  overlaps the hero's bottom edge by 72px, laid out in two columns with smaller icons.
- **Badges move.** "e-Visa" / "Popular" sat on the hidden photo, so on phones they
  appear in the hero next to the visa-type pill.
- **"On-Time Guaranteed"** moves below the card on phones.
- **Required Documents** (`src/components/DocumentList.tsx`): phones show the first 6
  documents with a "Show all N documents" / "Show fewer" toggle (`MOBILE_VISIBLE`).
  Desktop shows every document and no toggle. Japan's section went from ~1,240px to
  ~636px.
- **All viewports:** the "Submit correct and complete documents…" warning was removed.

Alternatives considered: hero-only, split hero, framed banner; for documents, a grouped
accordion (needs a per-document category in the schema), a dense two-column list (loses
the bracketed details), and a must-have / "if it applies" split (depends on wording).

### Home page (`src/components/HomeContent.tsx`, `FilterBar.tsx`)

- **All viewports:** the region, visa-type and processing-time dropdowns were removed;
  only search remains. `FilterBar` now has `variant: "pills" | "search"`; the dropdown
  variant was deleted. The `/countries` page keeps its region pills.
- **Phones:** only the first 10 cards show (`MOBILE_CARD_LIMIT`), followed by a
  "View all countries →" link to `/countries`. While the visitor is searching, every
  match shows and the link is hidden.

### Navbar (`src/components/Nav.tsx`, `ThemeToggle.tsx`)

- The sliding sun/moon switch is replaced on phones by a 36px round icon button: a moon
  in light mode, a sun in dark mode (the icon shows the mode you'll switch to). Desktop
  keeps the slider.
- The CTA reads "Free Consultation" on one line on phones; desktop keeps
  "Get Free Consultation".
- Known gap, deliberately left: there is still no menu on phones, so Home / Countries /
  About / Blog / Contact are only reachable from the footer. A hamburger menu was
  proposed and declined for now.

### Country card (`src/components/CountryCard.tsx`)

- On phones the tall frosted panel (name, type, date, difficulty) is replaced by a
  compact frosted caption: small round flag + name, "Visa by {date}", difficulty. Visa
  type is left for the country page. The large centre flag is hidden. The caption is
  ~75px of a ~239px card (was ~55%).
- The card's root link gained `block` so its aspect ratio holds when wrapped.

## Content fix

Hungary had no landmark photo (broken image on its card and page). Added the Hungarian
Parliament Building facade from Wikimedia Commons (`Hungarian_Parliament.jpg`, public
domain) as `public/landmarks/hu.jpg`, cropped to 480×800, and set its
`landmark_image_url` to `/landmarks/hu.jpg`. It is the only country photo served from
`public/` rather than Vercel Blob.
