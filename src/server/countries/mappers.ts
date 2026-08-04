import type { Country, CountryRegion, Difficulty, VisaCategory } from "@/data/countries";
import type { CountryRow, NewCountryRow } from "@/server/db/schema";

export function rowToCountry(row: CountryRow): Country {
  return {
    name: row.name,
    flag: row.flag,
    code: row.code,
    region: row.region as CountryRegion,
    type: row.type,
    entry: row.entry,
    processing: row.processing,
    processingDaysEstimate: row.processingDaysEstimate,
    fee: row.fee,
    evisa: row.evisa,
    visaCategory: row.visaCategory as VisaCategory,
    difficulty: row.difficulty as Difficulty,
    popular: row.popular,
    notes: row.notes,
    ...(row.lengthOfStay !== null ? { lengthOfStay: row.lengthOfStay } : {}),
    ...(row.packages !== null ? { packages: row.packages } : {}),
    ...(row.documents !== null ? { documents: row.documents } : {}),
    ...(row.faqs !== null ? { faqs: row.faqs } : {}),
    ...(row.landmarkImageUrl !== null ? { landmarkImageUrl: row.landmarkImageUrl } : {}),
    ...(row.sceneryImageUrl !== null ? { sceneryImageUrl: row.sceneryImageUrl } : {}),
  };
}

export function countryToRow(country: Country): NewCountryRow {
  return {
    code: country.code,
    name: country.name,
    flag: country.flag,
    region: country.region,
    type: country.type,
    entry: country.entry,
    processing: country.processing,
    processingDaysEstimate: country.processingDaysEstimate,
    fee: country.fee,
    evisa: country.evisa,
    visaCategory: country.visaCategory,
    difficulty: country.difficulty,
    popular: country.popular,
    notes: country.notes,
    lengthOfStay: country.lengthOfStay ?? null,
    landmarkImageUrl: country.landmarkImageUrl ?? null,
    sceneryImageUrl: country.sceneryImageUrl ?? null,
    packages: country.packages ?? null,
    documents: country.documents ?? null,
    faqs: country.faqs ?? null,
  };
}
