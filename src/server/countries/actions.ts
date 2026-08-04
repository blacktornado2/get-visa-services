"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db/client";
import { countries } from "@/server/db/schema";
import { countryInputSchema } from "@/server/schema/country";

export type ActionResult = { ok: true } | { ok: false; error: string };

function revalidateCountry(code: string) {
  revalidatePath(`/countries/${code}`);
  revalidatePath("/countries");
  revalidatePath("/");
}

export async function upsertCountry(input: unknown): Promise<ActionResult> {
  const parsed = countryInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }

  const data = parsed.data;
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
  await db.insert(countries).values(row).onConflictDoUpdate({ target: countries.code, set: row });

  revalidateCountry(data.code);
  return { ok: true };
}

export async function deleteCountry(code: string): Promise<ActionResult> {
  await db.delete(countries).where(eq(countries.code, code));
  revalidateCountry(code);
  return { ok: true };
}
