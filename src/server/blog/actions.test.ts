import { describe, it, expect, vi, beforeEach } from "vitest";
import { featuredPost } from "@/server/__fixtures__/blog-posts";

const onConflictDoUpdate = vi.fn(async () => undefined);
const values = vi.fn(() => ({ onConflictDoUpdate }));
const insert = vi.fn(() => ({ values }));
const del = vi.fn(() => ({ where: vi.fn(async () => undefined) }));
const updateWhere = vi.fn(async () => undefined);
const updateSet = vi.fn(() => ({ where: updateWhere }));
const update = vi.fn(() => ({ set: updateSet }));
const revalidatePath = vi.fn();

// Row(s) returned by the requireNew "does this slug already exist" SELECT.
// Only consulted when a test calls upsertPost with { requireNew: true }.
let selectResult: { slug: string }[] = [];
const selectWhere = vi.fn(async () => selectResult);
const selectFrom = vi.fn(() => ({ where: selectWhere }));
const select = vi.fn(() => ({ from: selectFrom }));

// assertAdmin() reads the admin cookie via next/headers, which throws outside
// a real request context — mock it so tests exercise the authorized path by
// default. The one unauthorized test below overrides cookieValue.
let cookieValue: string | undefined = "test-admin-password";
const cookies = vi.fn(async () => ({ get: () => (cookieValue === undefined ? undefined : { value: cookieValue }) }));

vi.mock("@/server/db/client", () => ({ db: { insert, delete: del, update, select } }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/headers", () => ({ cookies }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("ADMIN_PASSWORD", "test-admin-password");
  cookieValue = "test-admin-password";
  selectResult = [];
});

function validPost(overrides: Record<string, unknown> = {}) {
  return {
    slug: featuredPost.slug,
    title: featuredPost.title,
    excerpt: featuredPost.excerpt,
    readTime: featuredPost.readTime,
    publishedAt: "2026-06-28",
    heroImageUrl: null,
    content: featuredPost.content,
    isPublished: true,
    isFeatured: false,
    ...overrides,
  };
}

describe("upsertPost", () => {
  it("rejects the write when the admin cookie is missing or wrong", async () => {
    cookieValue = "wrong-password";
    const { upsertPost } = await import("./actions");
    await expect(upsertPost(validPost())).rejects.toThrow("Unauthorised");
    expect(insert).not.toHaveBeenCalled();
  });

  it("rejects invalid input without touching the database", async () => {
    const { upsertPost } = await import("./actions");
    const result = await upsertPost({ slug: "NOPE SLUG" });
    expect(result.ok).toBe(false);
    expect(insert).not.toHaveBeenCalled();
  });

  it("writes a valid post", async () => {
    const { upsertPost } = await import("./actions");
    const result = await upsertPost(validPost());
    expect(result.ok).toBe(true);
    expect(onConflictDoUpdate).toHaveBeenCalled();
  });

  it("saves related-content settings into their columns, defaulting to automatic", async () => {
    const { upsertPost } = await import("./actions");
    await upsertPost(validPost({ morePosts: { auto: false, picks: ["a", "b"] } }));
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        autoCoveredCountries: true,
        coveredCountryCodes: [],
        autoMorePosts: false,
        morePostSlugs: ["a", "b"],
      })
    );
    expect(values).toHaveBeenCalledWith(expect.not.objectContaining({ morePosts: expect.anything() }));
  });

  it("rejects more hand-picked articles than the section shows", async () => {
    const { upsertPost } = await import("./actions");
    const result = await upsertPost(validPost({ morePosts: { auto: false, picks: ["a", "b", "c", "d"] } }));
    expect(result.ok).toBe(false);
    expect(insert).not.toHaveBeenCalled();
  });

  it("revalidates every post and country page, which list related posts", async () => {
    const { upsertPost } = await import("./actions");
    await upsertPost(validPost());
    expect(revalidatePath).toHaveBeenCalledWith("/blog/[slug]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/countries/[code]", "page");
  });

  it("revalidates the post page, the blog listing, and the home page", async () => {
    const { upsertPost } = await import("./actions");
    await upsertPost(validPost());
    const paths = revalidatePath.mock.calls.map((c) => c[0]);
    expect(paths).toContain(`/blog/${featuredPost.slug}`);
    expect(paths).toContain("/blog");
    expect(paths).toContain("/");
  });

  it("resets any existing featured post before writing a newly-featured one", async () => {
    // The partial unique index on isFeatured=true allows only one featured
    // post, so setting a new one must clear the old one first or the write
    // would violate the constraint.
    const { upsertPost } = await import("./actions");
    await upsertPost(validPost({ isFeatured: true }));
    expect(updateSet).toHaveBeenCalledWith({ isFeatured: false });
    expect(update.mock.invocationCallOrder[0]).toBeLessThan(onConflictDoUpdate.mock.invocationCallOrder[0]);
  });

  it("does not touch other posts' featured status when this post isn't featured", async () => {
    const { upsertPost } = await import("./actions");
    await upsertPost(validPost({ isFeatured: false }));
    expect(update).not.toHaveBeenCalled();
  });

  it("rejects requireNew when the slug already exists, without writing", async () => {
    selectResult = [{ slug: featuredPost.slug }];
    const { upsertPost } = await import("./actions");
    const result = await upsertPost(validPost(), { requireNew: true });
    expect(result.ok).toBe(false);
    expect(insert).not.toHaveBeenCalled();
  });

  it("allows requireNew when the slug does not exist yet", async () => {
    selectResult = [];
    const { upsertPost } = await import("./actions");
    const result = await upsertPost(validPost(), { requireNew: true });
    expect(result.ok).toBe(true);
  });

  it("does not check for an existing slug when requireNew is not set", async () => {
    const { upsertPost } = await import("./actions");
    await upsertPost(validPost());
    expect(select).not.toHaveBeenCalled();
  });
});

describe("deletePost", () => {
  it("rejects the delete when the admin cookie is missing or wrong", async () => {
    cookieValue = "wrong-password";
    const { deletePost } = await import("./actions");
    await expect(deletePost(featuredPost.slug)).rejects.toThrow("Unauthorised");
    expect(del).not.toHaveBeenCalled();
  });

  it("deletes and revalidates the post page, the blog listing, and the home page", async () => {
    const { deletePost } = await import("./actions");
    const result = await deletePost(featuredPost.slug);
    expect(result.ok).toBe(true);
    expect(del).toHaveBeenCalled();
    const paths = revalidatePath.mock.calls.map((c) => c[0]);
    expect(paths).toContain(`/blog/${featuredPost.slug}`);
    expect(paths).toContain("/blog");
    expect(paths).toContain("/");
  });
});
