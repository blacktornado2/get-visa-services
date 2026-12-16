import { describe, it, expect, vi, beforeEach } from "vitest";
import { countries as fixtures } from "@/server/__fixtures__/countries";

const onConflictDoUpdate = vi.fn(async () => undefined);
const values = vi.fn(() => ({ onConflictDoUpdate }));
const insert = vi.fn(() => ({ values }));
const del = vi.fn(() => ({ where: vi.fn(async () => undefined) }));
const revalidatePath = vi.fn();

// Row(s) returned by the pre-write SELECT of the country's current image
// URLs (a `.from().where(...)` query). Defaults to "no existing row"
// (brand-new country / nothing to clean up); individual tests override this
// to simulate an existing row.
let selectResult: { landmarkImageUrl: string | null; sceneryImageUrl: string | null }[] = [];
const selectWhere = vi.fn(async () => selectResult);

// Result of the MAX(display_order) lookup — a bare `.from(countries)` query
// with no `.where(...)`, so it's modeled as a directly-awaitable thenable
// rather than going through selectWhere.
let nextOrderResult: { max: number }[] = [{ max: -1 }];
const selectFrom = vi.fn(() => {
  const thenable = Promise.resolve(nextOrderResult) as Promise<unknown> & { where: typeof selectWhere };
  thenable.where = selectWhere;
  return thenable;
});
const select = vi.fn(() => ({ from: selectFrom }));

const blobDel = vi.fn(async () => undefined);

// assertAdmin() reads the admin cookie via next/headers, which throws outside
// a real request context — mock it so tests exercise the authorized path by
// default. The one unauthorized test below overrides cookieValue.
let cookieValue: string | undefined = "test-admin-password";
const cookies = vi.fn(async () => ({ get: () => (cookieValue === undefined ? undefined : { value: cookieValue }) }));

vi.mock("@/server/db/client", () => ({ db: { insert, delete: del, select } }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@vercel/blob", () => ({ del: blobDel }));
vi.mock("next/headers", () => ({ cookies }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("ADMIN_PASSWORD", "test-admin-password");
  cookieValue = "test-admin-password";
  selectResult = [];
  nextOrderResult = [{ max: -1 }];
});

describe("upsertCountry", () => {
  it("rejects the write when the admin cookie is missing or wrong", async () => {
    cookieValue = "wrong-password";
    const { upsertCountry } = await import("./actions");
    await expect(upsertCountry(fixtures.find((c) => c.code === "fr"))).rejects.toThrow("Unauthorised");
    expect(insert).not.toHaveBeenCalled();
  });

  it("rejects invalid input without touching the database", async () => {
    const { upsertCountry } = await import("./actions");
    const result = await upsertCountry({ code: "NOPE" });
    expect(result.ok).toBe(false);
    expect(insert).not.toHaveBeenCalled();
  });

  it("writes a valid country", async () => {
    const { upsertCountry } = await import("./actions");
    const result = await upsertCountry(fixtures.find((c) => c.code === "fr"));
    expect(result.ok).toBe(true);
    expect(onConflictDoUpdate).toHaveBeenCalled();
  });

  it("writes to the database before revalidating, so the cache is never refreshed with stale data", async () => {
    const { upsertCountry } = await import("./actions");
    await upsertCountry(fixtures.find((c) => c.code === "fr"));
    expect(onConflictDoUpdate.mock.invocationCallOrder[0]).toBeLessThan(revalidatePath.mock.invocationCallOrder[0]);
  });

  it("saves related-content settings into their columns, defaulting to automatic", async () => {
    const { upsertCountry } = await import("./actions");
    const france = fixtures.find((c) => c.code === "fr")!;
    await upsertCountry({ ...france, similarCountries: { auto: false, picks: ["de", "it"] } });
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        autoRelatedPosts: true,
        relatedPostSlugs: [],
        autoSimilarCountries: false,
        similarCountryCodes: ["de", "it"],
      })
    );
  });

  it("rejects duplicate hand-picked countries", async () => {
    const { upsertCountry } = await import("./actions");
    const france = fixtures.find((c) => c.code === "fr")!;
    const result = await upsertCountry({ ...france, similarCountries: { auto: false, picks: ["de", "de"] } });
    expect(result.ok).toBe(false);
  });

  it("revalidates every country and post page, which list related countries", async () => {
    const { upsertCountry } = await import("./actions");
    await upsertCountry(fixtures.find((c) => c.code === "fr"));
    expect(revalidatePath).toHaveBeenCalledWith("/countries/[code]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/blog/[slug]", "page");
  });

  it("revalidates the country page, the listing and the home page", async () => {
    const { upsertCountry } = await import("./actions");
    await upsertCountry(fixtures.find((c) => c.code === "fr"));
    const paths = revalidatePath.mock.calls.map((c) => c[0]);
    expect(paths).toContain("/countries/fr");
    expect(paths).toContain("/countries");
    expect(paths).toContain("/");
  });

  it("deletes the previous blob(s) once the row is updated when an image URL changes", async () => {
    selectResult = [
      { landmarkImageUrl: "https://blob.example/landmarks/old-fr.jpg", sceneryImageUrl: "https://blob.example/scenery/old-fr.jpg" },
    ];
    const { upsertCountry } = await import("./actions");
    const input = {
      ...fixtures.find((c) => c.code === "fr"),
      landmarkImageUrl: "https://blob.example/landmarks/new-fr.jpg",
      sceneryImageUrl: "https://blob.example/scenery/new-fr.jpg",
    };
    const result = await upsertCountry(input);
    expect(result.ok).toBe(true);
    expect(blobDel).toHaveBeenCalledWith([
      "https://blob.example/landmarks/old-fr.jpg",
      "https://blob.example/scenery/old-fr.jpg",
    ]);
    // The delete must happen after the write succeeds, never before.
    expect(onConflictDoUpdate.mock.invocationCallOrder[0]).toBeLessThan(blobDel.mock.invocationCallOrder[0]);
  });

  it("does not delete anything when the image URLs are unchanged", async () => {
    selectResult = [
      { landmarkImageUrl: "https://blob.example/landmarks/fr.jpg", sceneryImageUrl: "https://blob.example/scenery/fr.jpg" },
    ];
    const { upsertCountry } = await import("./actions");
    const input = {
      ...fixtures.find((c) => c.code === "fr"),
      landmarkImageUrl: "https://blob.example/landmarks/fr.jpg",
      sceneryImageUrl: "https://blob.example/scenery/fr.jpg",
    };
    const result = await upsertCountry(input);
    expect(result.ok).toBe(true);
    expect(blobDel).not.toHaveBeenCalled();
  });

  it("does not delete anything for a brand-new country (no prior row)", async () => {
    selectResult = [];
    const { upsertCountry } = await import("./actions");
    const input = {
      ...fixtures.find((c) => c.code === "fr"),
      landmarkImageUrl: "https://blob.example/landmarks/fr.jpg",
      sceneryImageUrl: "https://blob.example/scenery/fr.jpg",
    };
    const result = await upsertCountry(input);
    expect(result.ok).toBe(true);
    expect(blobDel).not.toHaveBeenCalled();
  });

  it("does not fail the save when blob deletion throws", async () => {
    selectResult = [
      { landmarkImageUrl: "https://blob.example/landmarks/old-fr.jpg", sceneryImageUrl: null },
    ];
    blobDel.mockRejectedValueOnce(new Error("blob store unreachable"));
    const { upsertCountry } = await import("./actions");
    const input = {
      ...fixtures.find((c) => c.code === "fr"),
      landmarkImageUrl: "https://blob.example/landmarks/new-fr.jpg",
      sceneryImageUrl: null,
    };
    const result = await upsertCountry(input);
    expect(result.ok).toBe(true);
  });

  it("assigns MAX(display_order)+1 to a brand-new country", async () => {
    selectResult = []; // no existing row for this code
    nextOrderResult = [{ max: 4 }];
    const { upsertCountry } = await import("./actions");
    const result = await upsertCountry(fixtures.find((c) => c.code === "fr"));
    expect(result.ok).toBe(true);
    expect(values).toHaveBeenCalledWith(expect.objectContaining({ displayOrder: 5 }));
  });

  it("does not touch displayOrder when updating an existing country", async () => {
    selectResult = [{ landmarkImageUrl: null, sceneryImageUrl: null }];
    const { upsertCountry } = await import("./actions");
    await upsertCountry(fixtures.find((c) => c.code === "fr"));
    expect(values).toHaveBeenCalledWith(expect.not.objectContaining({ displayOrder: expect.anything() }));
  });

  it("rejects requireNew when the code already exists, without writing", async () => {
    selectResult = [{ landmarkImageUrl: null, sceneryImageUrl: null }];
    const { upsertCountry } = await import("./actions");
    const result = await upsertCountry(fixtures.find((c) => c.code === "fr"), { requireNew: true });
    expect(result.ok).toBe(false);
    expect(insert).not.toHaveBeenCalled();
  });

  it("allows requireNew when the code does not exist yet", async () => {
    selectResult = [];
    const { upsertCountry } = await import("./actions");
    const result = await upsertCountry(fixtures.find((c) => c.code === "fr"), { requireNew: true });
    expect(result.ok).toBe(true);
  });
});

describe("deleteCountry", () => {
  it("rejects the delete when the admin cookie is missing or wrong", async () => {
    cookieValue = "wrong-password";
    const { deleteCountry } = await import("./actions");
    await expect(deleteCountry("fr")).rejects.toThrow("Unauthorised");
    expect(del).not.toHaveBeenCalled();
  });

  it("deletes and revalidates", async () => {
    const { deleteCountry } = await import("./actions");
    const result = await deleteCountry("fr");
    expect(result.ok).toBe(true);
    expect(del).toHaveBeenCalled();
    expect(revalidatePath.mock.calls.map((c) => c[0])).toContain("/countries");
    expect(revalidatePath.mock.calls.map((c) => c[0])).toContain("/visa-consultant-gurgaon");
  });

  it("deletes the country's blob(s) once the row is gone", async () => {
    selectResult = [
      { landmarkImageUrl: "https://blob.example/landmarks/fr.jpg", sceneryImageUrl: "https://blob.example/scenery/fr.jpg" },
    ];
    const { deleteCountry } = await import("./actions");
    const result = await deleteCountry("fr");
    expect(result.ok).toBe(true);
    expect(blobDel).toHaveBeenCalledWith([
      "https://blob.example/landmarks/fr.jpg",
      "https://blob.example/scenery/fr.jpg",
    ]);
  });

  it("does not call blob delete when the country had no images", async () => {
    selectResult = [{ landmarkImageUrl: null, sceneryImageUrl: null }];
    const { deleteCountry } = await import("./actions");
    const result = await deleteCountry("fr");
    expect(result.ok).toBe(true);
    expect(blobDel).not.toHaveBeenCalled();
  });

  it("does not fail the delete when blob deletion throws", async () => {
    selectResult = [{ landmarkImageUrl: "https://blob.example/landmarks/fr.jpg", sceneryImageUrl: null }];
    blobDel.mockRejectedValueOnce(new Error("blob store unreachable"));
    const { deleteCountry } = await import("./actions");
    const result = await deleteCountry("fr");
    expect(result.ok).toBe(true);
  });
});
