import type { Metadata } from "next";
import Link from "next/link";
import { Check, Clock, MapPin, Phone } from "lucide-react";
import { getAllCountries } from "@/server/countries/queries";
import { FaqAccordion } from "@/components/FaqAccordion";
import { CtaBanner } from "@/components/CtaBanner";
import type { Faq } from "@/data/faqs";
import { BUSINESS, SITE_URL, jsonLdString } from "@/lib/business";

const PATH = "/visa-consultant-gurgaon";
const TITLE = "Gurgaon Visa Office — Tourist, Business & Schengen Visas";
const DESCRIPTION =
  "Looking for a visa consultant in Gurgaon? GVS helps travellers and companies in Gurugram with tourist, business, Schengen and e-Visas from our Udyog Vihar, Sector 18 office. Free consultation.";

export const metadata: Metadata = {
  // Absolute (no site-name suffix) so Google shows the whole title without cutting it off.
  title: { absolute: `${TITLE} | GVS` },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: `${TITLE} | GVS`, description: DESCRIPTION, url: PATH },
};

const SERVICES = [
  {
    title: "Tourist Visas",
    detail: "Holidays and family trips — document checklist, review, appointment booking and filing.",
  },
  {
    title: "Schengen Visas",
    detail: "France, Germany, Italy, Switzerland and the rest of Europe, including cover letters and itineraries.",
  },
  {
    title: "Business & Corporate Visas",
    detail: "Visas for Gurgaon companies sending teams abroad, with a dedicated account manager for 5+ travellers.",
  },
  {
    title: "e-Visas",
    detail: "Fast online visas for destinations like Dubai, Singapore, Thailand, Vietnam and Sri Lanka.",
  },
];

const AREAS = [
  "Udyog Vihar",
  "Cyber City & DLF Phases 1–5",
  "Golf Course Road",
  "Sohna Road",
  "MG Road",
  "Sushant Lok",
  "South City",
  "Sector 14–57",
  "New Gurgaon & Dwarka Expressway",
  "Manesar",
];

const REASONS = [
  "Honest profile check before you pay — we tell you about weak spots up front",
  "Applications filed within 48 hours of complete documents",
  "A named consultant on WhatsApp for every case",
  "Corporate packages with consolidated billing for teams",
];

const GURGAON_FAQS: Faq[] = [
  {
    question: "Where is your visa office in Gurgaon?",
    answer: `Our office is at ${BUSINESS.addressDisplay}, in Udyog Vihar, a short drive from Cyber City. Call ${BUSINESS.phoneDisplay} before visiting so a consultant is free to meet you.`,
  },
  {
    question: "What are your office hours?",
    answer: `We are open ${BUSINESS.hoursDisplay}. You can also reach us on WhatsApp at ${BUSINESS.phoneDisplay}.`,
  },
  {
    question: "Do I need to visit the office to apply?",
    answer:
      "No. Most clients start with a free call or WhatsApp consultation and share documents online. You are welcome to visit our Gurgaon office if you prefer to meet in person.",
  },
  {
    question: "How much do your visa services cost?",
    answer:
      "Our service plans start at ₹1,499 per application. Embassy, VFS/BLS and other government fees are separate, and we confirm the full amount before you pay.",
  },
  {
    question: "Do you handle visas for companies in Gurgaon?",
    answer:
      "Yes. We manage business and group visas for corporates across Gurugram, with a dedicated account manager, consolidated document review and monthly invoicing for teams of 5 or more.",
  },
];

export default async function GurgaonPage() {
  const popular = (await getAllCountries()).filter((c) => c.popular);

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: GURGAON_FAQS.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Visa Consultant in Gurgaon", item: `${SITE_URL}${PATH}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbJsonLd) }} />

      <section className="bg-[linear-gradient(135deg,var(--gradient-hero-start),var(--gradient-hero-end))] px-8 pb-14 pt-20 text-white md:py-[140px] md:pb-[72px]">
        <div className="mx-auto max-w-[1200px]">
          <p className="text-sm text-white/70">
            <Link href="/">Home</Link> / Gurgaon
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold md:text-5xl">Visa Consultant in Gurgaon</h1>
          <p className="mt-4 max-w-2xl text-white/80">
            Get Visa Services (GVS) is a Gurgaon-based visa consultancy, serving travellers and companies across
            Gurugram since {BUSINESS.foundingYear} and backed by Vagabond Holidays, in travel since{" "}
            {BUSINESS.parentFoundingYear}. Tourist, business, Schengen and e-Visas for 40+ countries, handled end to
            end from our Udyog Vihar office.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/contact"
              className="rounded-btn bg-white px-6 py-3 text-sm font-semibold text-nav-surface transition-transform duration-200 hover:-translate-y-0.5"
            >
              Book Free Consultation
            </Link>
            <a
              href={BUSINESS.phoneHref}
              className="rounded-btn border border-white/40 px-6 py-3 text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
            >
              📞 {BUSINESS.phoneDisplay}
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-8 py-16 md:py-[100px]">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div className="md:col-span-2">
            <h2 className="font-display text-3xl font-bold text-foreground">Visa Services for Gurugram Travellers</h2>
            <p className="mt-4 text-foreground-secondary">
              Whether you are planning a family holiday to Europe, a business trip to the USA or a quick getaway to
              Dubai, our Gurgaon team prepares your file, books your embassy or VFS appointment and tracks your
              application until the visa is in your hands.
            </p>
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {SERVICES.map((s) => (
                <div key={s.title} className="rounded-card border border-card-border bg-surface p-5">
                  <h3 className="font-display text-base font-semibold text-foreground">{s.title}</h3>
                  <p className="mt-2 text-sm text-foreground-secondary">{s.detail}</p>
                </div>
              ))}
            </div>
            <Link href="/services" className="mt-6 inline-block text-sm font-semibold text-accent">
              See services &amp; pricing →
            </Link>
          </div>

          <aside className="space-y-4 rounded-card border border-card-border bg-surface p-6 md:self-start">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">Our Gurgaon Office</p>
            <p className="flex gap-3 text-sm text-foreground">
              <MapPin size={18} className="mt-0.5 shrink-0 text-accent" />
              <span>{BUSINESS.addressDisplay}</span>
            </p>
            <p className="flex gap-3 text-sm text-foreground">
              <Clock size={18} className="mt-0.5 shrink-0 text-accent" />
              <span>{BUSINESS.hoursDisplay}</span>
            </p>
            <p className="flex gap-3 text-sm text-foreground">
              <Phone size={18} className="mt-0.5 shrink-0 text-accent" />
              <a href={BUSINESS.phoneHref}>{BUSINESS.phoneDisplay}</a>
            </p>
            <a
              href={BUSINESS.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-sm font-semibold text-accent"
            >
              Get directions →
            </a>
          </aside>
        </div>
      </section>

      {popular.length > 0 && (
        <section className="bg-surface px-8 py-16 md:py-[100px]">
          <div className="mx-auto max-w-[1200px]">
            <h2 className="font-display text-3xl font-bold text-foreground">Popular Visas from Gurgaon</h2>
            <p className="mt-4 max-w-2xl text-foreground-secondary">
              Fees, processing times and document checklists for the destinations our Gurgaon clients apply for most.
            </p>
            <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
              {popular.map((c) => (
                <li key={c.code}>
                  <Link
                    href={`/countries/${c.code}`}
                    className="flex items-center gap-2 rounded-card border border-card-border bg-background px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:border-accent"
                  >
                    <span aria-hidden>{c.flag}</span>
                    {c.name} Visa
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-[1200px] px-8 py-16 md:py-[100px]">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-bold text-foreground">Why Gurgaon Chooses GVS</h2>
            <ul className="mt-6 space-y-3">
              {REASONS.map((r) => (
                <li key={r} className="flex items-start gap-2 text-sm text-foreground-secondary">
                  <Check size={16} className="mt-0.5 shrink-0 text-accent" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-3xl font-bold text-foreground">Areas We Serve in Gurugram</h2>
            <p className="mt-4 text-sm text-foreground-secondary">
              Clients reach us from across the city — in person, over the phone or on WhatsApp:
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {AREAS.map((a) => (
                <li
                  key={a}
                  className="rounded-full border border-card-border px-3 py-1 text-xs text-foreground-secondary"
                >
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="px-8 pb-16 md:pb-[100px]">
        <div className="mx-auto max-w-[1200px]">
          <h2 className="text-center font-display text-3xl font-bold text-foreground md:text-4xl">
            Gurgaon Visa Office — FAQs
          </h2>
          <div className="mt-8">
            <FaqAccordion faqs={GURGAON_FAQS} />
          </div>
        </div>
      </section>

      <CtaBanner
        heading="Talk to a Visa Expert in Gurgaon"
        subcopy="Free consultation — get a clear checklist and timeline for your application."
        primary={{ label: "Book Free Consultation", href: "/contact" }}
        secondary={{ label: "📞 Call Now", href: BUSINESS.phoneHref }}
      />
    </>
  );
}
