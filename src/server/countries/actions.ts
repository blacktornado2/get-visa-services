"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { del } from "@vercel/blob";
import { db } from "@/server/db/client";
import { countries } from "@/server/db/schema";
import { countryInputSchema } from "@/server/schema/country";
import { assertAdmin } from "@/server/auth";

export type ActionResult = { ok: true } | { ok: false; error: string };

function revalidateCountry(code: string) {
  revalidatePath(`/countries/${code}`);
  revalidatePath("/countries");
  revalidatePath("/");
}

export async function upsertCountry(input: unknown): Promise<ActionResult> {
  await assertAdmin();
  const parsed = countryInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }

  const data = parsed.data;

  // Fetch the current image URLs before overwriting the row so we can tell
  // whether this save actually replaces an image (vs. an unrelated field
  // edit that just passes the existing URLs through unchanged). Returns
  // nothing for a brand-new country code, which is fine — nothing to clean up.
  const existing = await db
    .select({ landmarkImageUrl: countries.landmarkImageUrl, sceneryImageUrl: countries.sceneryImageUrl })
    .from(countries)
    .where(eq(countries.code, data.code));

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
    updatedAt: new Date(),
  };
  // `row` has no displayOrder, so a genuinely new code (nothing in this admin
  // creates one today) would get the column's default of 0 and tie with
  // France's existing displayOrder=0, with an undefined Postgres tiebreak.
  // Fine while unreachable; if a "create country" flow is ever added, give it
  // an explicit MAX(display_order)+1 rather than relying on this default.
  await db.insert(countries).values(row).onConflictDoUpdate({ target: countries.code, set: row });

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
