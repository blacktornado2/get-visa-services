import type { Metadata } from "next";
import type { ReactNode } from "react";
import { FileText, LogIn, Clock, IndianRupee, CalendarCheck, Gauge, CalendarRange, type LucideIcon } from "lucide-react";
import { notFound } from "next/navigation";
import type { Country } from "@/data/types";
import { getAllCountries, getCountryByCode } from "@/server/countries/queries";
import { VisaByDate } from "@/components/VisaByDate";
import { FaqAccordion } from "@/components/FaqAccordion";
import { PackageSwitcher } from "@/components/PackageSwitcher";
import { GuaranteeCard } from "@/components/GuaranteeCard";
import { TrustBadge } from "@/components/TrustBadge";
import { Reveal } from "@/components/Reveal";
import { DocumentList } from "@/components/DocumentList";
import { stripInlineLinks } from "@/lib/inline-links";
import { relatedPostsFor, similarCountriesFor } from "@/lib/related-content";
import { getPublishedPosts } from "@/server/blog/queries";
import { BlogCard } from "@/components/BlogCard";
import { CountryCard } from "@/components/CountryCard";

const difficultyColor: Record<Country["difficulty"], string> = {
  Easy: "text-difficulty-easy",
  Moderate: "text-difficulty-moderate",
  Hard: "text-difficulty-hard",
};

function InfoField({
  icon: Icon,
  label,
  value,
  valueClassName,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center gap-2.5 md:gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 md:h-11 md:w-11">
        <Icon className="h-[18px] w-[18px] text-accent md:h-5 md:w-5" />
      </span>
      <div className="min-w-0">
        <dt className="text-foreground-secondary">{label}</dt>
        <dd
          className={`mt-0.5 font-semibold underline decoration-1 underline-offset-2 ${valueClassName ?? "text-foreground"}`}
        >
          {value}
        </dd>
      </div>
    </div>
  );
}

export async function generateStaticParams() {
  const countries = await getAllCountries();
  return countries.map((c) => ({ code: c.code }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const country = await getCountryByCode(code);
  if (!country) return {};

  const title = `${country.name} Visa for Indians — Fees, Processing Time & Documents`;
  const description = `Apply for your ${country.name} ${country.type} with GVS: ${country.processing} processing, fees from ${country.fee}, complete document checklist, and expert support.`;

  return {
    title,
    description,
    alternates: { canonical: `/countries/${country.code}` },
    openGraph: {
      title,
      description,
      url: `/countries/${country.code}`,
      images: [{ url: country.sceneryImageUrl ?? `/landmarks/${country.code}.jpg`, width: 1600, height: 600 }],
    },
  };
}

export default async function CountryPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const country = await getCountryByCode(code);
  if (!country) notFound();

  const [allCountries, posts] = await Promise.all([getAllCountries(), getPublishedPosts()]);
  const relatedPosts = relatedPostsFor(country, posts);
  const similar = similarCountriesFor(country, allCountries);

  const faqJsonLd = country.faqs && {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: country.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: stripInlineLinks(faq.answer) },
    })),
  };

  return (
    <>
      {faqJsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      )}
      {/* Mobile-first: on small screens the hero is taller and the facts card below
          overlaps its bottom edge (the side landmark photo is hidden). From md up
          the original two-photo layout is restored. */}
      <section className="relative isolate overflow-hidden px-5 pb-[120px] pt-[88px] text-white md:px-8 md:pb-[96px] md:pt-[110px]">
        {/* Wide scenery shot behind the hero — a different subject than the portrait
            landmark in /landmarks used by the card and the detail panel below.
            Neutral black overlays only: a flat wash to knock the photo back, plus a
            scrim weighted to the text side. */}
        <img
          src={country.sceneryImageUrl ?? `/scenery/${country.code}.jpg`}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="absolute inset-0 -z-10 h-full w-full object-cover object-center"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-black/25" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(0,0,0,0.55),rgba(0,0,0,0.25)_45%,rgba(0,0,0,0.05))]"
        />

        <div className="mx-auto max-w-[1200px]">
          <h1 className="font-display text-4xl font-bold [text-shadow:0_2px_6px_rgba(0,0,0,0.55),0_10px_36px_rgba(0,0,0,0.6)] md:text-5xl">
            {country.flag} {country.name}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-block rounded-pill border border-white/25 bg-black/25 px-4 py-1 text-sm font-semibold text-white backdrop-blur-sm">
              {country.type}
            </span>
            {/* On desktop these badges sit on the landmark photo; mobile hides that photo. */}
            {country.evisa && (
              <span className="rounded-pill bg-accent/90 px-3 py-1 text-xs font-semibold text-white md:hidden">
                e-Visa
              </span>
            )}
            {country.popular && (
              <span className="rounded-pill bg-white/90 px-3 py-1 text-xs font-semibold text-black md:hidden">
                Popular
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 pb-16 md:px-8 md:py-[100px]">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-5">
          <div className="relative hidden aspect-[3/4] overflow-hidden rounded-card border border-card-border md:col-span-2 md:block">
            <img
              src={country.landmarkImageUrl ?? `/landmarks/${country.code}.jpg`}
              alt={`Famous landmark in ${country.name}`}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute left-2 top-2 flex gap-1">
              {country.evisa && (
                <span className="rounded-pill bg-accent/90 px-2 py-1 text-[11px] font-semibold text-white">
                  e-Visa
                </span>
              )}
              {country.popular && (
                <span className="rounded-pill bg-white/90 px-2 py-1 text-[11px] font-semibold text-black">
                  Popular
                </span>
              )}
            </div>
          </div>

          <div className="md:col-span-3">
            <div className="hidden md:block">
              <TrustBadge className="mb-6" />
            </div>

            <dl className="relative z-10 -mt-[72px] grid grid-cols-2 gap-x-4 gap-y-5 rounded-card border border-card-border bg-surface p-5 text-[13px] shadow-[0_12px_32px_rgba(26,10,15,0.12)] md:mt-0 md:gap-x-6 md:gap-y-6 md:rounded-none md:border-0 md:bg-transparent md:p-0 md:text-sm md:shadow-none">
              <InfoField icon={FileText} label="Visa Type" value={country.type} />
              <InfoField icon={LogIn} label="Entry" value={country.entry} />
              <InfoField icon={Clock} label="Processing Time" value={country.processing} />
              <InfoField icon={IndianRupee} label="Fee" value={country.fee} />
              <InfoField
                icon={CalendarCheck}
                label="Get Visa By"
                value={<VisaByDate processingDaysEstimate={country.processingDaysEstimate} />}
              />
              <InfoField
                icon={Gauge}
                label="Difficulty"
                value={country.difficulty}
                valueClassName={difficultyColor[country.difficulty]}
              />
              {country.lengthOfStay && (
                <InfoField icon={CalendarRange} label="Length of Stay" value={country.lengthOfStay} />
              )}
            </dl>

            <div className="mt-6 md:hidden">
              <TrustBadge />
            </div>

            <GuaranteeCard />

            <a
              href="/contact"
              className="mt-8 inline-block rounded-btn bg-[linear-gradient(135deg,var(--gradient-cta-start),var(--gradient-cta-end))] px-6 py-3 text-sm font-semibold text-white transition-[filter,transform] duration-200 hover:brightness-110 active:scale-[0.98]"
            >
              Apply for {country.name} Visa
            </a>
          </div>
        </div>

        {country.packages && (
          <Reveal className="mt-20">
            <h2 className="font-display text-3xl font-bold text-foreground">Service Packages</h2>
            <p className="mt-2 text-foreground-secondary">Choose the level of support that fits your application.</p>
            <div className="mt-8">
              <PackageSwitcher packages={country.packages} />
            </div>
          </Reveal>
        )}

        {country.documents && (
          <Reveal className="mt-20">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-3xl font-bold text-foreground">Required Documents</h2>
              <span className="rounded-pill bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                {country.documents.length} {country.documents.length === 1 ? "document" : "documents"}
              </span>
            </div>
            <p className="mt-2 text-foreground-secondary">
              Have these ready before you start your {country.name} visa application.
            </p>
            <div className="mt-6 rounded-card border border-card-border bg-surface p-5 md:mt-8 md:p-8">
              <DocumentList documents={country.documents} />
            </div>
          </Reveal>
        )}

        {country.faqs && (
          <Reveal className="mt-20">
            <h2 className="font-display text-3xl font-bold text-foreground">Frequently Asked Questions</h2>
            <div className="mt-8">
              <FaqAccordion faqs={country.faqs} />
            </div>
          </Reveal>
        )}

        {relatedPosts.length > 0 && (
          <Reveal className="mt-20">
            <h2 className="font-display text-3xl font-bold text-foreground">{country.name} Visa Guides</h2>
            <p className="mt-2 text-foreground-secondary">Tips and checklists from our blog.</p>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedPosts.map((post) => (
                <BlogCard key={post.slug} post={post} />
              ))}
            </div>
          </Reveal>
        )}

        {similar.length > 0 && (
          <Reveal className="mt-20">
            <h2 className="font-display text-3xl font-bold text-foreground">Explore Similar Countries</h2>
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              {similar.map((c) => (
                <CountryCard key={c.code} country={c} />
              ))}
            </div>
          </Reveal>
        )}
      </section>
    </>
  );
}
