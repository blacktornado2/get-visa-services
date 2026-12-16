"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { del } from "@vercel/blob";
import { db } from "@/server/db/client";
import { countries } from "@/server/db/schema";
import { countryInputSchema } from "@/server/schema/country";
import { assertAdmin } from "@/server/auth";
import { linkColumns } from "./mappers";

export type ActionResult = { ok: true } | { ok: false; error: string };

function revalidateCountry(code: string) {
  revalidatePath(`/countries/${code}`);
  revalidatePath("/countries");
  revalidatePath("/");
  // The Gurgaon page lists the popular countries.
  revalidatePath("/visa-consultant-gurgaon");
  // Countries feed "Explore similar countries" on every country page and the
  // "Visas covered" chips on blog posts.
  revalidatePath("/countries/[code]", "page");
  revalidatePath("/blog/[slug]", "page");
}

async function nextDisplayOrder(): Promise<number> {
  const [{ max }] = await db
    .select({ max: sql<number>`coalesce(max(${countries.displayOrder}), -1)` })
    .from(countries);
  return Number(max) + 1;
}

export async function upsertCountry(input: unknown, opts?: { requireNew?: boolean }): Promise<ActionResult> {
  await assertAdmin();
  const parsed = countryInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }

  const data = parsed.data;

  // Fetch the current image URLs before overwriting the row so we can tell
  // whether this save actually replaces an image (vs. an unrelated field
  // edit that just passes the existing URLs through unchanged). Empty for a
  // brand-new country code — doubles as the "does this code already exist"
  // check below.
  const existing = await db
    .select({ landmarkImageUrl: countries.landmarkImageUrl, sceneryImageUrl: countries.sceneryImageUrl })
    .from(countries)
    .where(eq(countries.code, data.code));

  // The admin's "new country" form sets requireNew so it can never silently
  // overwrite an existing country just because someone typed a code that's
  // already taken — upsertCountry would otherwise clobber it via
  // onConflictDoUpdate below without any warning.
  if (opts?.requireNew && existing.length > 0) {
    return { ok: false, error: `A country with code "${data.code}" already exists.` };
  }

  const row = {
    code: data.code,
    name: data.name,
    flag: data.flag,
    region: data.region,
    type: data.type,
    entry: data.entry,
    processing: data.processing,
    processingDaysEstimate: data.processingDaysEstimate,
    fee: data.fee,
    evisa: data.evisa,
    visaCategory: data.visaCategory,
    difficulty: data.difficulty,
    popular: data.popular,
    notes: data.notes,
    lengthOfStay: data.lengthOfStay ?? null,
    landmarkImageUrl: data.landmarkImageUrl ?? null,
    sceneryImageUrl: data.sceneryImageUrl ?? null,
    packages: data.packages ?? null,
    documents: data.documents ?? null,
    faqs: data.faqs ?? null,
    ...linkColumns(data),
    updatedAt: new Date(),
  };

  // A brand-new code has no existing row to inherit a displayOrder from, so
  // give it MAX(display_order)+1 explicitly — otherwise it would fall back
  // to the column's default of 0 and tie with whichever country already
  // holds that value, with an undefined Postgres tiebreak.
  const finalRow = existing.length === 0 ? { ...row, displayOrder: await nextDisplayOrder() } : row;

  await db.insert(countries).values(finalRow).onConflictDoUpdate({ target: countries.code, set: finalRow });

  // Now that the row is safely updated, delete any blob that was replaced.
  // Only URLs that existed before, are non-null, and differ from what was
  // just saved qualify — an unchanged image never triggers a delete.
  const previous = existing[0];
  const staleUrls = [
    previous?.landmarkImageUrl && previous.landmarkImageUrl !== row.landmarkImageUrl
      ? previous.landmarkImageUrl
      : null,
    previous?.sceneryImageUrl && previous.sceneryImageUrl !== row.sceneryImageUrl ? previous.sceneryImageUrl : null,
  ].filter((url): url is string => url !== null);
  if (staleUrls.length > 0) {
    try {
      await del(staleUrls);
    } catch (error) {
      // A leftover blob is harmless clutter, not a correctness problem —
      // don't fail the save over it. Log for visibility only.
      console.error("Failed to delete stale blob(s) after country update:", error);
    }
  }

  revalidateCountry(data.code);
  return { ok: true };
}

export async function deleteCountry(code: string): Promise<ActionResult> {
  await assertAdmin();

  const existing = await db
    .select({ landmarkImageUrl: countries.landmarkImageUrl, sceneryImageUrl: countries.sceneryImageUrl })
    .from(countries)
    .where(eq(countries.code, code));

  await db.delete(countries).where(eq(countries.code, code));

  const staleUrls = [existing[0]?.landmarkImageUrl, existing[0]?.sceneryImageUrl].filter(
    (url): url is string => !!url
  );
  if (staleUrls.length > 0) {
    try {
      await del(staleUrls);
    } catch (error) {
      // A leftover blob is harmless clutter, not a correctness problem —
      // don't fail the delete over it. Log for visibility only.
      console.error("Failed to delete blob(s) after country delete:", error);
    }
  }

  revalidateCountry(code);
  return { ok: true };
}
