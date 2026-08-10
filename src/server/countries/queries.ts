import { eq, asc } from "drizzle-orm";
import { db } from "@/server/db/client";
import { countries } from "@/server/db/schema";
import type { Country } from "@/data/countries";
import { rowToCountry } from "./mappers";

export async function getAllCountries(): Promise<Country[]> {
  const rows = await db.select().from(countries).orderBy(asc(countries.displayOrder));
  return rows.map(rowToCountry);
}

export async function getCountryByCode(code: string): Promise<Country | null> {
  const rows = await db.select().from(countries).where(eq(countries.code, code));
  return rows[0] ? rowToCountry(rows[0]) : null;
}
