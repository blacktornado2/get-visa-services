import { z } from "zod";
import { RELATED_LIMITS } from "@/lib/related-content";
import { linkSettingSchema } from "./link-setting";

// Accepts either a valid absolute URL ("https://boi.gov.in") or a path starting
// with "/" ("/contact", "/blog/schengen-guide"); rejects bare strings like "contact-us".
export function isAbsoluteUrlOrSitePath(value: string): boolean {
  if (value.startsWith("/")) return true;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export const blogBlockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text: z.string().min(1) }),
  z.object({ type: z.literal("heading"), text: z.string().min(1) }),
  z.object({ type: z.literal("list"), items: z.array(z.string().min(1)).min(1) }),
  z.object({ type: z.literal("image"), seed: z.string(), alt: z.string() }),
  z.object({
    type: z.literal("link"),
    text: z.string().min(1),
    href: z.string().min(1).refine(isAbsoluteUrlOrSitePath, "Must be a full URL or a path starting with /"),
    newTab: z.boolean(),
  }),
]);

export const blogPostInputSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and hyphens only"),
  title: z.string().min(1),
  excerpt: z.string().min(1),
  readTime: z.string().min(1),
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD"),
  // Not .url() — this field also holds legacy picsum seed strings (e.g.
  // "schengen-travel") for posts that haven't had a real image uploaded yet,
  // and must stay saveable as-is until they do.
  heroImageUrl: z.string().min(1).nullable().optional(),
  content: z.array(blogBlockSchema).min(1),
  isPublished: z.boolean(),
  isFeatured: z.boolean(),
  coveredCountries: linkSettingSchema(),
  morePosts: linkSettingSchema(RELATED_LIMITS.morePosts),
});

export type BlogPostInput = z.infer<typeof blogPostInputSchema>;
