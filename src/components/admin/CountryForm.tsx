"use client";

import { useState } from "react";
import type { Country } from "@/data/countries";
import { upsertCountry } from "@/server/countries/actions";
import { Field, SelectField, CheckField } from "./Field";

const REGIONS = ["europe", "americas", "asia", "middleeast", "africa"] as const;
const CATEGORIES = ["evisa", "arrival", "embassy"] as const;
const DIFFICULTIES = ["Easy", "Moderate", "Hard"] as const;

export function CountryForm({ country }: { country: Country }) {
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(formData: FormData) {
    setSaving(true);
    setStatus(null);
    const result = await upsertCountry({
      code: country.code,
      name: String(formData.get("name")),
      flag: String(formData.get("flag")),
      region: String(formData.get("region")),
      type: String(formData.get("type")),
      entry: String(formData.get("entry")),
      processing: String(formData.get("processing")),
      // An emptied field yields "" from FormData; Number("") is 0, not NaN, so an
      // empty input would otherwise silently save as "0 days" instead of failing
      // validation. Forcing NaN here lets countryInputSchema's z.number() reject it
      // with a visible error like every other invalid entry.
      processingDaysEstimate:
        formData.get("processingDaysEstimate") === "" ? NaN : Number(formData.get("processingDaysEstimate")),
      fee: String(formData.get("fee")),
      evisa: formData.get("evisa") === "on",
      visaCategory: String(formData.get("visaCategory")),
      difficulty: String(formData.get("difficulty")),
      popular: formData.get("popular") === "on",
      notes: String(formData.get("notes")),
      lengthOfStay: String(formData.get("lengthOfStay")) || null,
      landmarkImageUrl: country.landmarkImageUrl ?? null,
      sceneryImageUrl: country.sceneryImageUrl ?? null,
      packages: country.packages ?? null,
      documents: country.documents ?? null,
      faqs: country.faqs ?? null,
    });
    setSaving(false);
    setStatus(result.ok ? "Saved" : result.error);
  }

  return (
    <form action={onSubmit} className="rounded-card border border-card-border bg-surface p-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name" name="name" defaultValue={country.name} />
        <Field label="Flag emoji" name="flag" defaultValue={country.flag} />
        <SelectField label="Region" name="region" options={REGIONS} defaultValue={country.region} />
        <Field label="Visa type" name="type" defaultValue={country.type} />
        <Field label="Entry" name="entry" defaultValue={country.entry} />
        <Field label="Processing (display)" name="processing" defaultValue={country.processing} />
        <Field
          label="Processing days estimate"
          name="processingDaysEstimate"
          type="number"
          defaultValue={country.processingDaysEstimate}
        />
        <Field label="Fee (display)" name="fee" defaultValue={country.fee} />
        <SelectField label="Category" name="visaCategory" options={CATEGORIES} defaultValue={country.visaCategory} />
        <SelectField label="Difficulty" name="difficulty" options={DIFFICULTIES} defaultValue={country.difficulty} />
        <Field label="Length of stay" name="lengthOfStay" defaultValue={country.lengthOfStay} />
        <Field label="Notes" name="notes" defaultValue={country.notes} />
      </div>

      <div className="mt-4 flex gap-6">
        <CheckField label="e-Visa" name="evisa" defaultChecked={country.evisa} />
        <CheckField label="Popular" name="popular" defaultChecked={country.popular} />
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="rounded-btn bg-[linear-gradient(135deg,var(--gradient-cta-start),var(--gradient-cta-end))] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        {status && <span className="text-sm text-foreground-secondary">{status}</span>}
      </div>
    </form>
  );
}
