import type { Faq } from "@/data/faqs";

export type CountryRegion = "europe" | "americas" | "asia" | "middleeast" | "africa";
export type VisaCategory = "evisa" | "arrival" | "embassy";
export type Difficulty = "Easy" | "Moderate" | "Hard";

export type VisaPackage = {
  name: string;
  price: string;
  features: string[];
};

// How one related-content section on a page is filled: automatically (see
// src/lib/related-content.ts) or from the admin's hand-picked slugs/codes, in
// the order picked. Picks are kept while on automatic so switching back to
// manual restores them. Absent means the default: automatic, nothing picked.
export type LinkSetting = { auto: boolean; picks: string[] };

export type Country = {
  name: string;
  flag: string;
  code: string;
  region: CountryRegion;
  type: string;
  entry: string;
  processing: string;
  processingDaysEstimate: number;
  fee: string;
  evisa: boolean;
  visaCategory: VisaCategory;
  difficulty: Difficulty;
  popular: boolean;
  notes: string;
  // Optional fields migrated from legacy per-country landing pages (e.g. getvisaservices.in/us-visa/).
  // Only populated for countries migrated so far; the detail page omits sections that are absent.
  lengthOfStay?: string;
  packages?: VisaPackage[];
  documents?: string[];
  faqs?: Faq[];
  // Populated from the database after migration; components fall back to the
  // /landmarks/ and /scenery/ paths when absent.
  landmarkImageUrl?: string | null;
  sceneryImageUrl?: string | null;
  // "Related guides" (blog slugs) and "Explore similar countries" (country codes).
  relatedPosts?: LinkSetting;
  similarCountries?: LinkSetting;
};

export type BlogBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "image"; seed: string; alt: string }
  | { type: "list"; items: string[] }
  | { type: "link"; text: string; href: string; newTab: boolean };

export type BlogPost = {
  slug: string;
  title: string;
  date: string;
  readTime: string;
  excerpt: string;
  imageSeed: string;
  content: BlogBlock[];
  // "Visas covered in this guide" (country codes) and "More articles" (blog slugs).
  coveredCountries?: LinkSetting;
  morePosts?: LinkSetting;
};
