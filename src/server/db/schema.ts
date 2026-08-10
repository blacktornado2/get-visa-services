import { sql } from "drizzle-orm";
import { boolean, check, date, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { Faq } from "@/data/faqs";
import type { VisaPackage } from "@/data/countries";
import type { BlogBlock } from "@/data/blog-posts";

export const countries = pgTable(
  "countries",
  {
    code: text("code").primaryKey(),
    displayOrder: integer("display_order").notNull().default(0),
    name: text("name").notNull(),
    flag: text("flag").notNull(),
    region: text("region").notNull(),
    type: text("type").notNull(),
    entry: text("entry").notNull(),
    processing: text("processing").notNull(),
    processingDaysEstimate: integer("processing_days_estimate").notNull(),
    fee: text("fee").notNull(),
    evisa: boolean("evisa").notNull(),
    visaCategory: text("visa_category").notNull(),
    difficulty: text("difficulty").notNull(),
    popular: boolean("popular").notNull(),
    notes: text("notes").notNull(),
    lengthOfStay: text("length_of_stay"),
    landmarkImageUrl: text("landmark_image_url"),
    sceneryImageUrl: text("scenery_image_url"),
    packages: jsonb("packages").$type<VisaPackage[]>(),
    documents: jsonb("documents").$type<string[]>(),
    faqs: jsonb("faqs").$type<Faq[]>(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("countries_region_check", sql`${t.region} in ('europe','americas','asia','middleeast','africa')`),
    check("countries_visa_category_check", sql`${t.visaCategory} in ('evisa','arrival','embassy')`),
    check("countries_difficulty_check", sql`${t.difficulty} in ('Easy','Moderate','Hard')`),
  ]
);

export const blogPosts = pgTable(
  "blog_posts",
  {
    slug: text("slug").primaryKey(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull(),
    readTime: text("read_time").notNull(),
    publishedAt: date("published_at").notNull(),
    heroImageUrl: text("hero_image_url"),
    content: jsonb("content").$type<BlogBlock[]>().notNull(),
    isPublished: boolean("is_published").notNull().default(false),
    isFeatured: boolean("is_featured").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("blog_posts_one_featured").on(t.isFeatured).where(sql`${t.isFeatured}`)]
);

export type CountryRow = typeof countries.$inferSelect;
export type NewCountryRow = typeof countries.$inferInsert;
export type BlogPostRow = typeof blogPosts.$inferSelect;
export type NewBlogPostRow = typeof blogPosts.$inferInsert;
