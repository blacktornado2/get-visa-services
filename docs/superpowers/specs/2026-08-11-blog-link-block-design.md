# Blog Link Block — Design

## Overview

Blog post content is a `BlogBlock[]` of `paragraph` / `heading` / `list` / `image` blocks, rendered as plain React children with no markdown or HTML parsing ([src/app/blog/[slug]/page.tsx](../../../src/app/blog/%5Bslug%5D/page.tsx)). Pasting a URL or an `<a>` tag into a paragraph today renders as inert visible text — there is no way to add a working link to blog content. This spec adds a fifth block type, `link`, so editors can insert a working hyperlink (to an external site or another page on getvisaservices.in) as its own line in a post.

## Goals

- Editors can add a block that renders as a real, clickable inline hyperlink.
- Supports both full external URLs and relative paths to other pages on this site.
- Editor controls whether the link opens in a new tab.

## Non-goals

- No rich-text/WYSIWYG editing, and no inline links inside `paragraph`/`heading` text (e.g. markdown `[text](url)` syntax) — this is a standalone block, matching how `image` and `list` already work.
- No automatic internal-vs-external detection or `next/link` `Link` usage — a plain `<a>` handles both cases identically and keeps the new-tab behavior fully editor-controlled.
- No visual/CTA-button styling — renders as a plain inline text link, not a button.

## Data model

New `BlogBlock` variant, added to the existing union in [src/data/types.ts](../../../src/data/types.ts):

```ts
| { type: "link"; text: string; href: string; newTab: boolean }
```

Corresponding case added to `blogBlockSchema` in [src/server/schema/blog.ts](../../../src/server/schema/blog.ts):

```ts
z.object({
  type: z.literal("link"),
  text: z.string().min(1),
  href: z.string().min(1).refine(isAbsoluteUrlOrSitePath, "Must be a full URL or a path starting with /"),
  newTab: z.boolean(),
})
```

`isAbsoluteUrlOrSitePath(value)` accepts either a valid absolute URL (`https://boi.gov.in`) or a path starting with `/` (`/contact`, `/blog/schengen-guide`); it rejects bare strings like `contact-us`.

No database migration: `content` is a `jsonb` column typed via `.$type<BlogBlock[]>()` in [src/server/db/schema.ts](../../../src/server/db/schema.ts), so a new discriminated-union member only requires the TS type and Zod schema change.

## Admin editor

[src/components/admin/BlockEditor.tsx](../../../src/components/admin/BlockEditor.tsx): add `"Link"` to the block-type `<select>`, with a new empty item `{ type: "link", text: "", href: "", newTab: false }`. The link case renders three inputs: link text, URL/path, and an "Open in new tab" checkbox.

## Rendering

New switch case in [src/app/blog/[slug]/page.tsx](../../../src/app/blog/%5Bslug%5D/page.tsx):

```tsx
case "link":
  return (
    <p key={i}>
      <a
        href={block.href}
        className="text-accent underline underline-offset-2"
        {...(block.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {block.text}
      </a>
    </p>
  );
```

`rel="noopener noreferrer"` is only added alongside `target="_blank"`, since it has no effect otherwise.

## Testing

- New unit test file `src/server/schema/blog.test.ts` covering `isAbsoluteUrlOrSitePath` / the `link` block schema case: accepts an absolute URL and a `/`-prefixed path, rejects a bare string and an empty string.
- No changes needed to `mappers.test.ts` or `actions.test.ts` — both round-trip `content` opaquely today and will keep doing so with the new block type.
