CREATE TABLE "blog_posts" (
	"slug" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"excerpt" text NOT NULL,
	"read_time" text NOT NULL,
	"published_at" date NOT NULL,
	"hero_image_url" text,
	"content" jsonb NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "countries" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"flag" text NOT NULL,
	"region" text NOT NULL,
	"type" text NOT NULL,
	"entry" text NOT NULL,
	"processing" text NOT NULL,
	"processing_days_estimate" integer NOT NULL,
	"fee" text NOT NULL,
	"evisa" boolean NOT NULL,
	"visa_category" text NOT NULL,
	"difficulty" text NOT NULL,
	"popular" boolean NOT NULL,
	"notes" text NOT NULL,
	"length_of_stay" text,
	"landmark_image_url" text,
	"scenery_image_url" text,
	"packages" jsonb,
	"documents" jsonb,
	"faqs" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "countries_region_check" CHECK ("countries"."region" in ('europe','americas','asia','middleeast','africa')),
	CONSTRAINT "countries_visa_category_check" CHECK ("countries"."visa_category" in ('evisa','arrival','embassy')),
	CONSTRAINT "countries_difficulty_check" CHECK ("countries"."difficulty" in ('Easy','Moderate','Hard'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "blog_posts_one_featured" ON "blog_posts" USING btree ("is_featured") WHERE "blog_posts"."is_featured";