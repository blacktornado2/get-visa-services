import Link from "next/link";
import { getAllCountries } from "@/server/countries/queries";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const countries = await getAllCountries();

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-foreground">Content</h1>
      <h2 className="mt-8 font-display text-xl font-semibold text-foreground">Countries ({countries.length})</h2>
      <ul className="mt-4 divide-y divide-card-border rounded-card border border-card-border bg-surface">
        {countries.map((country) => (
          <li key={country.code}>
            <Link
              href={`/admin/countries/${country.code}`}
              className="flex items-center justify-between px-5 py-3 text-sm hover:bg-accent/5"
            >
              <span className="text-foreground">
                {country.flag} {country.name}
              </span>
              <span className="text-foreground-secondary">
                {country.fee} · {country.processing}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
