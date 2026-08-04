import { describe, it, expect, vi, beforeEach } from "vitest";
import { countries as fixtures } from "@/data/countries";

const onConflictDoUpdate = vi.fn(async () => undefined);
const values = vi.fn(() => ({ onConflictDoUpdate }));
const insert = vi.fn(() => ({ values }));
const del = vi.fn(() => ({ where: vi.fn(async () => undefined) }));
const revalidatePath = vi.fn();

vi.mock("@/server/db/client", () => ({ db: { insert, delete: del } }));
vi.mock("next/cache", () => ({ revalidatePath }));

beforeEach(() => vi.clearAllMocks());

describe("upsertCountry", () => {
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

  it("revalidates the country page, the listing and the home page", async () => {
    const { upsertCountry } = await import("./actions");
    await upsertCountry(fixtures.find((c) => c.code === "fr"));
    const paths = revalidatePath.mock.calls.map((c) => c[0]);
    expect(paths).toContain("/countries/fr");
    expect(paths).toContain("/countries");
    expect(paths).toContain("/");
  });
});

describe("deleteCountry", () => {
  it("deletes and revalidates", async () => {
    const { deleteCountry } = await import("./actions");
    const result = await deleteCountry("fr");
    expect(result.ok).toBe(true);
    expect(del).toHaveBeenCalled();
    expect(revalidatePath.mock.calls.map((c) => c[0])).toContain("/countries");
  });
});
