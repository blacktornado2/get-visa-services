import { describe, it, expect, vi, beforeEach } from "vitest";
import { countries as fixtures } from "@/server/__fixtures__/countries";
import { countryToRow } from "./mappers";

const rows = fixtures.map((c) => ({ ...countryToRow(c), updatedAt: new Date() }));

const orderBy = vi.fn(async () => rows);
const where = vi.fn(async () => rows.slice(0, 1));
const from = vi.fn(() => ({ orderBy, where }));

vi.mock("@/server/db/client", () => ({ db: { select: () => ({ from }) } }));

beforeEach(() => vi.clearAllMocks());

describe("getAllCountries", () => {
  it("returns every country as a domain object", async () => {
    const { getAllCountries } = await import("./queries");
    const result = await getAllCountries();
    expect(result).toHaveLength(43);
    expect(result[0]).toStrictEqual(fixtures[0]);
  });

  it("orders the query rather than relying on insertion order", async () => {
    const { getAllCountries } = await import("./queries");
    await getAllCountries();
    expect(orderBy).toHaveBeenCalled();
  });
});

describe("getCountryByCode", () => {
  it("returns a single country", async () => {
    const { getCountryByCode } = await import("./queries");
    expect(await getCountryByCode("fr")).toStrictEqual(fixtures[0]);
  });

  it("returns null when the code is unknown", async () => {
    where.mockResolvedValueOnce([]);
    const { getCountryByCode } = await import("./queries");
    expect(await getCountryByCode("zz")).toBeNull();
  });
});
