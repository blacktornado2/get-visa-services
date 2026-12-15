import { isExternalHref, parseInlineLinks } from "@/lib/inline-links";

// Renders `[text](href)` links found in editor-written text as real inline <a>
// tags alongside the surrounding plain text — see src/lib/inline-links.ts.
// No hooks, so it works in both server and client components. Site-internal
// links stay in the same tab; external ones open a new tab.
export function InlineText({ text }: { text: string }) {
  return (
    <>
      {parseInlineLinks(text).map((segment, i) =>
        segment.type === "link" ? (
          <a
            key={i}
            href={segment.href}
            className="text-accent"
            {...(isExternalHref(segment.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {segment.text}
          </a>
        ) : (
          <span key={i}>{segment.value}</span>
        )
      )}
    </>
  );
}
