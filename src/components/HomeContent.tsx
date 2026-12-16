"use client";

import { useMemo, useState } from "react";
import { HowItWorks } from "@/components/HowItWorks";
import { FilterBar } from "@/components/FilterBar";
import { CountryCard } from "@/components/CountryCard";
import { StatTile } from "@/components/StatTile";
import { TestimonialCard } from "@/components/TestimonialCard";
import { AsSeenOn } from "@/components/AsSeenOn";
import { FaqAccordion } from "@/components/FaqAccordion";
import { CtaBanner } from "@/components/CtaBanner";
import { BlogMarquee } from "@/components/BlogMarquee";
import { Reveal } from "@/components/Reveal";
import type { Country } from "@/data/types";
import type { BlogPost } from "@/data/types";
import { testimonials } from "@/data/testimonials";
import { faqs } from "@/data/faqs";
import { matchesFilters, type CountryFilters } from "@/lib/country-filters";

const MOBILE_CARD_LIMIT = 10;

export function HomeContent({
  popularCountries,
  posts,
}: {
  popularCountries: Country[];
  posts: BlogPost[];
}) {
  const [filters, setFilters] = useState<CountryFilters>({
    search: "",
    region: "all",
    visaCategory: "all",
    processingSpeed: "all",
  });

  const filteredCountries = useMemo(
    () => popularCountries.filter((c) => matchesFilters(c, filters)),
    [filters, popularCountries]
  );

  return (
    <>
      <section id="countries" className="mx-auto max-w-[1200px] px-8 pb-[50px] pt-[70px]">
        {/* The page's only <h1>: carries the "visa consultant in Gurgaon" search phrase without
            changing the look of the section, styled like the site's other small eyebrow labels. */}
        <h1 className="text-center text-xs font-semibold uppercase tracking-[2px] text-accent">
          Visa Consultant in Gurgaon · Get Visa Services
        </h1>
        <h2 className="mt-2 text-center font-display text-5xl font-bold text-foreground">Popular Countries</h2>
        <p className="mx-auto mt-4 max-w-xl text-center text-foreground-secondary">
          Trusted visa support for the destinations Indian travelers book most.
        </p>
        <div className="mt-8">
          <FilterBar variant="search" filters={filters} onChange={setFilters} />
        </div>
        <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
          {filteredCountries.map((c, i) => (
            // Phones show only the first MOBILE_CARD_LIMIT cards unless the visitor is
            // searching; desktop always shows them all.
            <div key={c.name} className={!filters.search && i >= MOBILE_CARD_LIMIT ? "hidden md:block" : ""}>
              <CountryCard country={c} />
            </div>
          ))}
        </div>
        {!filters.search && filteredCountries.length > MOBILE_CARD_LIMIT && (
          <a
            href="/countries"
            className="mt-8 flex w-full items-center justify-center rounded-btn border border-card-border py-3 text-sm font-semibold text-accent active:scale-[0.98] md:hidden"
          >
            View all countries →
          </a>
        )}
      </section>

      <HowItWorks />

      <section className="mx-auto max-w-[1200px] px-8 py-[100px]">
        <Reveal>
          <h2 className="font-display text-4xl font-bold text-foreground">India&apos;s Most Trusted Visa Service Partner</h2>
          <p className="mt-4 max-w-2xl text-foreground-secondary">
            A trusted extension of Vagabond Holidays, GVS has grown from its Gurgaon headquarters in Udyog Vihar,
            Sector 18 into a visa consultancy trusted by travellers and corporates across Gurugram, Delhi NCR and the
            rest of India.
          </p>
          <p className="mt-4 max-w-2xl text-foreground-secondary">
            We cover visa requirements for 150+ countries, backed by consultants who track embassy rules daily so your
            application is never based on outdated information.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            <a href="/about" className="text-sm font-semibold text-accent">
              Talk to an Expert →
            </a>
            <a href="/visa-consultant-gurgaon" className="text-sm font-semibold text-accent">
              Visit Our Gurgaon Office →
            </a>
          </div>
        </Reveal>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { value: "10+", label: "Years of Experience" },
            { value: "500+", label: "Corporate Clients" },
            { value: "48hr", label: "Avg. Processing Start" },
            { value: "24/7", label: "Support Available" },
          ].map((stat, i) => (
            <Reveal key={stat.label} delay={i * 100}>
              <StatTile value={stat.value} label={stat.label} />
            </Reveal>
          ))}
        </div>
      </section>

      <section id="testimonials" className="bg-surface px-8 py-[100px]">
        <div className="mx-auto max-w-[1200px]">
          <Reveal>
            <h2 className="text-center font-display text-4xl font-bold text-foreground">What Our Clients Say</h2>
          </Reveal>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {testimonials.map((t, i) => (
              <Reveal key={t.name} delay={i * 120} className="h-full">
                <TestimonialCard testimonial={t} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <AsSeenOn />

      <BlogMarquee posts={posts} />

      <section id="faq" className="px-8 py-[100px]">
        <Reveal className="mx-auto max-w-[1200px]">
          <h2 className="text-center font-display text-4xl font-bold text-foreground">Frequently Asked Questions</h2>
          <div className="mt-8">
            <FaqAccordion faqs={faqs} />
          </div>
          <p className="mt-6 text-center text-sm text-foreground-secondary">
            Have more questions?{" "}
            <a href="/contact" className="font-semibold text-accent">
              Contact us →
            </a>
          </p>
        </Reveal>
      </section>

      <CtaBanner
        heading="Ready to Start Your Visa Journey?"
        subcopy="Talk to a visa expert today and get a clear plan for your application."
        primary={{ label: "Book Free Consultation", href: "/contact" }}
        secondary={{ label: "📞 Call Now", href: "tel:+919810545760" }}
      />
    </>
  );
}
