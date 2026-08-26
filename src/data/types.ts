import type { Faq } from "@/data/faqs";

export type CountryRegion = "europe" | "americas" | "asia" | "middleeast" | "africa";
export type VisaCategory = "evisa" | "arrival" | "embassy";
export type Difficulty = "Easy" | "Moderate" | "Hard";

export type VisaPackage = {
  name: string;
  price: string;
  features: string[];
};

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
};
