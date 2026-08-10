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
