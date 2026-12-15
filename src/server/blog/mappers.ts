import type { BlogPost } from "@/data/types";
import type { BlogPostRow, NewBlogPostRow } from "@/server/db/schema";
import { formatDisplayDate, parseDisplayDate } from "@/lib/blog-dates";
import { columnsToLinkSetting, linkSettingOrDefault } from "@/lib/link-settings";

export function rowToPost(row: BlogPostRow): BlogPost {
  const coveredCountries = columnsToLinkSetting(row.autoCoveredCountries, row.coveredCountryCodes);
  const morePosts = columnsToLinkSetting(row.autoMorePosts, row.morePostSlugs);
  return {
    slug: row.slug,
    title: row.title,
    date: formatDisplayDate(row.publishedAt),
    readTime: row.readTime,
    excerpt: row.excerpt,
    imageSeed: row.heroImageUrl ?? "",
    content: row.content,
    ...(coveredCountries ? { coveredCountries } : {}),
    ...(morePosts ? { morePosts } : {}),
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
    ...postLinkColumns(post),
  };
}

// The four related-content columns for a post, defaults filled in.
export function postLinkColumns(post: Pick<BlogPost, "coveredCountries" | "morePosts">) {
  const coveredCountries = linkSettingOrDefault(post.coveredCountries);
  const morePosts = linkSettingOrDefault(post.morePosts);
  return {
    autoCoveredCountries: coveredCountries.auto,
    coveredCountryCodes: coveredCountries.picks,
    autoMorePosts: morePosts.auto,
    morePostSlugs: morePosts.picks,
  };
}
