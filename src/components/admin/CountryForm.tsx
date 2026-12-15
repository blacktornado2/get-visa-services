"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Country } from "@/data/types";
import { upsertCountry, deleteCountry } from "@/server/countries/actions";
import { Field, SelectField, CheckField } from "./Field";
import { RepeatableList } from "./RepeatableList";
import { ImageSlot } from "./ImageSlot";
import { LinkPicker, type PickerOption } from "./LinkPicker";
import { RELATED_LIMITS } from "@/lib/related-content";

const REGIONS = ["europe", "americas", "asia", "middleeast", "africa"] as const;
const CATEGORIES = ["evisa", "arrival", "embassy"] as const;
const DIFFICULTIES = ["Easy", "Moderate", "Hard"] as const;

export function CountryForm({
  country,
  isNew = false,
  postOptions,
  countryOptions,
}: {
  country: Country;
  isNew?: boolean;
  postOptions: PickerOption[];
  countryOptions: PickerOption[];
}) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [packages, setPackages] = useState(country.packages ?? []);
  const [documents, setDocuments] = useState(country.documents ?? []);
  const [faqs, setFaqs] = useState(country.faqs ?? []);
  const [landmarkUrl, setLandmarkUrl] = useState(country.landmarkImageUrl ?? null);
  const [sceneryUrl, setSceneryUrl] = useState(country.sceneryImageUrl ?? null);
  const [relatedPosts, setRelatedPosts] = useState(country.relatedPosts);
  const [similarCountries, setSimilarCountries] = useState(country.similarCountries);

  async function onSubmit(formData: FormData) {
    setSaving(true);
    setStatus(null);
    const code = String(formData.get("code"));
    try {
      const result = await upsertCountry(
        {
          code,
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
          landmarkImageUrl: landmarkUrl,
          sceneryImageUrl: sceneryUrl,
          packages: packages.length ? packages : null,
          documents: documents.length ? documents : null,
          faqs: faqs.length ? faqs : null,
          relatedPosts,
          similarCountries,
        },
        isNew ? { requireNew: true } : undefined
      );
      if (result.ok && isNew) {
        router.push(`/admin/countries/${code}`);
        return;
      }
      setStatus(result.ok ? "Saved" : result.error);
    } catch {
      // upsertCountry's assertAdmin() throws rather than returning a result —
      // reachable if the session cookie expired or the password was rotated
      // while this form was open.
      setStatus("Your session has expired. Please log in again.");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!window.confirm(`Delete ${country.name}? This cannot be undone.`)) return;
    setDeleting(true);
    setStatus(null);
    try {
      const result = await deleteCountry(country.code);
      if (result.ok) {
        router.push("/admin");
        return;
      }
      setStatus(result.error);
    } catch {
      setStatus("Your session has expired. Please log in again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form action={onSubmit} className="rounded-card border border-card-border bg-surface p-6">
      {!isNew && <input type="hidden" name="code" value={country.code} />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {isNew && <Field label="Country code (2-letter ISO, e.g. fr)" name="code" defaultValue={country.code} />}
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

      <RepeatableList
        label="Packages"
        items={packages}
        emptyItem={() => ({ name: "", price: "", features: [] })}
        onChange={setPackages}
        renderItem={(pkg, update) => (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              value={pkg.name}
              onChange={(e) => update({ ...pkg, name: e.target.value })}
              placeholder="Package name"
              className="rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground"
            />
            <input
              value={pkg.price}
              onChange={(e) => update({ ...pkg, price: e.target.value })}
              placeholder="₹3,000 + GST"
              className="rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground"
            />
            <textarea
              value={pkg.features.join("\n")}
              onChange={(e) => update({ ...pkg, features: e.target.value.split("\n").filter(Boolean) })}
              rows={5}
              placeholder="One feature per line. Tip: [link text](/path) renders as a link"
              className="rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground sm:col-span-2"
            />
          </div>
        )}
      />

      <RepeatableList
        label="Required documents"
        items={documents}
        emptyItem={() => ""}
        onChange={setDocuments}
        renderItem={(doc, update) => (
          <input
            value={doc}
            onChange={(e) => update(e.target.value)}
            placeholder="Passport valid 6 months — tip: [link text](/path) renders as a link"
            className="w-full rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground"
          />
        )}
      />

      <RepeatableList
        label="FAQs"
        items={faqs}
        emptyItem={() => ({ question: "", answer: "" })}
        onChange={setFaqs}
        renderItem={(faq, update) => (
          <div className="space-y-2">
            <input
              value={faq.question}
              onChange={(e) => update({ ...faq, question: e.target.value })}
              placeholder="Question"
              className="w-full rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground"
            />
            <textarea
              value={faq.answer}
              onChange={(e) => update({ ...faq, answer: e.target.value })}
              rows={3}
              placeholder="Answer. Tip: [link text](/countries/us) renders as an inline link"
              className="w-full rounded-btn border border-card-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>
        )}
      />

      <div className="mt-8 space-y-4 border-t border-card-border pt-6">
        <p className="font-display text-lg font-semibold text-foreground">Related content</p>
        <LinkPicker
          label="Visa guides (blog posts)"
          autoHint="Shows up to 3 of the newest posts that link to or mention this country."
          setting={relatedPosts}
          options={postOptions}
          max={RELATED_LIMITS.relatedPosts}
          onChange={setRelatedPosts}
        />
        <LinkPicker
          label="Similar countries"
          autoHint="Shows 4 countries from the same region, popular ones first."
          setting={similarCountries}
          options={countryOptions.filter((o) => o.value !== country.code)}
          max={RELATED_LIMITS.similarCountries}
          onChange={setSimilarCountries}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ImageSlot label="Card image" value={landmarkUrl} prefix="landmarks" onChange={setLandmarkUrl} />
        <ImageSlot label="Hero image" value={sceneryUrl} prefix="scenery" onChange={setSceneryUrl} />
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button
          type="submit"
          disabled={saving || deleting}
          className="rounded-btn bg-[linear-gradient(135deg,var(--gradient-cta-start),var(--gradient-cta-end))] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? "Saving…" : isNew ? "Create country" : "Save"}
        </button>
        {status && <span className="text-sm text-foreground-secondary">{status}</span>}
      </div>

      {!isNew && (
        <div className="mt-10 border-t border-card-border pt-6">
          <button
            type="button"
            onClick={onDelete}
            disabled={saving || deleting}
            className="rounded-btn border border-difficulty-hard px-6 py-2.5 text-sm font-semibold text-difficulty-hard disabled:opacity-60"
          >
            {deleting ? "Deleting…" : "Delete this country"}
          </button>
        </div>
      )}
    </form>
  );
}
