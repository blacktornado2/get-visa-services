import { and, desc, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { blogPosts } from "@/server/db/schema";
import type { BlogPost } from "@/data/blog-posts";
import { rowToPost } from "./mappers";

export async function getPublishedPosts(): Promise<BlogPost[]> {
  const rows = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.isPublished, true))
    .orderBy(desc(blogPosts.publishedAt));
  return rows.map(rowToPost);
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  const rows = await db.select().from(blogPosts).where(eq(blogPosts.slug, slug));
  return rows[0] ? rowToPost(rows[0]) : null;
}

export async function getFeaturedPost(): Promise<BlogPost | null> {
  const rows = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.isFeatured, true), eq(blogPosts.isPublished, true)));
  return rows[0] ? rowToPost(rows[0]) : null;
}
