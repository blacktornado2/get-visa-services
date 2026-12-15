"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db/client";
import { blogPosts } from "@/server/db/schema";
import { blogPostInputSchema } from "@/server/schema/blog";
import type { ActionResult } from "@/server/countries/actions";
import { assertAdmin } from "@/server/auth";
import { postLinkColumns } from "./mappers";

function revalidatePost(slug: string) {
  revalidatePath(`/blog/${slug}`);
  revalidatePath("/blog");
  revalidatePath("/");
  // Posts feed "Related guides" on country pages and "More articles" on every
  // other post, so a post change touches all of them.
  revalidatePath("/blog/[slug]", "page");
  revalidatePath("/countries/[code]", "page");
}

export async function upsertPost(input: unknown, opts?: { requireNew?: boolean }): Promise<ActionResult> {
  await assertAdmin();
  const parsed = blogPostInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }

  // The admin's "new post" form sets requireNew so it can never silently
  // overwrite an existing post just because someone typed a slug that's
  // already taken — upsertPost would otherwise clobber it via
  // onConflictDoUpdate below without any warning.
  if (opts?.requireNew) {
    const existing = await db.select({ slug: blogPosts.slug }).from(blogPosts).where(eq(blogPosts.slug, parsed.data.slug));
    if (existing.length > 0) {
      return { ok: false, error: `A post with slug "${parsed.data.slug}" already exists.` };
    }
  }

  const { coveredCountries, morePosts, ...fields } = parsed.data;
  const row = {
    ...fields,
    heroImageUrl: fields.heroImageUrl ?? null,
    ...postLinkColumns({ coveredCountries, morePosts }),
    updatedAt: new Date(),
  };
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
