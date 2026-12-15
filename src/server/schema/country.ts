import { z } from "zod";
import { RELATED_LIMITS } from "@/lib/related-content";
import { linkSettingSchema } from "./link-setting";

export const visaPackageSchema = z.object({
  name: z.string().min(1),
  price: z.string().min(1),
  features: z.array(z.string().min(1)),
});

export const faqSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

export const countryInputSchema = z.object({
  code: z.string().regex(/^[a-z]{2}$/, "Must be a two-letter lowercase ISO code"),
  name: z.string().min(1),
  flag: z.string().min(1),
  region: z.enum(["europe", "americas", "asia", "middleeast", "africa"]),
  type: z.string().min(1),
  entry: z.string().min(1),
  processing: z.string().min(1),
  processingDaysEstimate: z.number().int().min(0),
  fee: z.string().min(1),
  evisa: z.boolean(),
  visaCategory: z.enum(["evisa", "arrival", "embassy"]),
  difficulty: z.enum(["Easy", "Moderate", "Hard"]),
  popular: z.boolean(),
  notes: z.string(),
  lengthOfStay: z.string().min(1).nullable().optional(),
  landmarkImageUrl: z.string().url().nullable().optional(),
  sceneryImageUrl: z.string().url().nullable().optional(),
  packages: z.array(visaPackageSchema).nullable().optional(),
  documents: z.array(z.string().min(1)).nullable().optional(),
  faqs: z.array(faqSchema).nullable().optional(),
  relatedPosts: linkSettingSchema(RELATED_LIMITS.relatedPosts),
  similarCountries: linkSettingSchema(RELATED_LIMITS.similarCountries),
});

export type CountryInput = z.infer<typeof countryInputSchema>;
