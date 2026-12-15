import Link from "next/link";
import { notFound } from "next/navigation";
import { getCountryByCode } from "@/server/countries/queries";
import { getLinkPickerOptions } from "@/server/admin-options";
import { CountryForm } from "@/components/admin/CountryForm";

export const dynamic = "force-dynamic";

export default async function EditCountry({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [country, options] = await Promise.all([getCountryByCode(code), getLinkPickerOptions()]);
  if (!country) notFound();

  return (
    <div>
      <Link href="/admin" className="text-sm text-accent">
        ← All content
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold text-foreground">
        {country.flag} {country.name}
      </h1>
      <div className="mt-6">
        <CountryForm country={country} {...options} />
      </div>
    </div>
  );
}
