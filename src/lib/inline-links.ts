export type InlineSegment = { type: "text"; value: string } | { type: "link"; text: string; href: string };

// Lightweight markdown-style link syntax: [text](href). Not a full markdown
// parser — just enough to let editors drop a working link into the middle of
// paragraph/heading text without a rich-text editor.
const LINK_PATTERN = /\[([^\]]+)\]\(([^\s)]+)\)/g;

export function parseInlineLinks(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(LINK_PATTERN)) {
    const index = match.index ?? 0;
    if (index > lastIndex) segments.push({ type: "text", value: text.slice(lastIndex, index) });
    segments.push({ type: "link", text: match[1], href: match[2] });
    lastIndex = index + match[0].length;
  }
  if (lastIndex < text.length) segments.push({ type: "text", value: text.slice(lastIndex) });

  return segments;
}

// Plain-text version of a string that may contain `[text](href)` links —
// for places that can't render links, like JSON-LD and meta descriptions.
export function stripInlineLinks(text: string): string {
  return text.replace(LINK_PATTERN, "$1");
}

// Anything that isn't a site-relative path (or an in-page anchor) leaves the site.
export function isExternalHref(href: string): boolean {
  return !href.startsWith("/") && !href.startsWith("#");
}
