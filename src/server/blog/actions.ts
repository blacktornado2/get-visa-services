"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db/client";
import { blogPosts } from "@/server/db/schema";
import { blogPostInputSchema } from "@/server/schema/blog";
import type { ActionResult } from "@/server/countries/actions";
import { assertAdmin } from "@/server/auth";

function revalidatePost(slug: string) {
  revalidatePath(`/blog/${slug}`);
  revalidatePath("/blog");
  revalidatePath("/");
}

export async function upsertPost(input: unknown): Promise<ActionResult> {
  await assertAdmin();
  const parsed = blogPostInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }

  const row = { ...parsed.data, heroImageUrl: parsed.data.heroImageUrl ?? null, updatedAt: new Date() };
  if (row.isFeatured) {
    await db.update(blogPosts).set({ isFeatured: false }).where(eq(blogPosts.isFeatured, true));
  }
  await db.insert(blogPosts).values(row).onConflictDoUpdate({ target: blogPosts.slug, set: row });

  revalidatePost(row.slug);
  return { ok: true };
}

export async function deletePost(slug: string): Promise<ActionResult> {
  await assertAdmin();
  await db.delete(blogPosts).where(eq(blogPosts.slug, slug));
  revalidatePost(slug);
  return { ok: true };
}
