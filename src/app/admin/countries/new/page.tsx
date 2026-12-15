import Link from "next/link";
import type { Country } from "@/data/types";
import { getLinkPickerOptions } from "@/server/admin-options";
import { CountryForm } from "@/components/admin/CountryForm";

export const dynamic = "force-dynamic";

const emptyCountry: Country = {
  code: "",
  name: "",
  flag: "",
  region: "europe",
  type: "",
  entry: "",
  processing: "",
  processingDaysEstimate: 0,
  fee: "",
  evisa: false,
  visaCategory: "evisa",
  difficulty: "Easy",
  popular: false,
  notes: "",
};

export default async function NewCountry() {
  const options = await getLinkPickerOptions();
  return (
    <div>
      <Link href="/admin" className="text-sm text-accent">
        ← All content
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold text-foreground">New country</h1>
      <div className="mt-6">
        <CountryForm country={emptyCountry} isNew {...options} />
      </div>
    </div>
  );
}
