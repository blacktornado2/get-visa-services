// One source for the business details Google reads (structured data) and the
// Gurgaon page shows, so name, address and phone stay identical everywhere.
// Keep these in step with the Google Business Profile.

export const SITE_URL = "https://getvisaservices.in";

export const BUSINESS = {
  name: "GVS – Get Visa Services",
  legalName: "Get Visa Services",
  phoneDisplay: "+91 98105 45760",
  phoneE164: "+91-98105-45760",
  phoneHref: "tel:+919810545760",
  email: "ggn@getvisaservices.in",
  // GVS itself launched in 2022; its parent, Vagabond Holidays, dates from 2017.
  foundingYear: "2022",
  parentFoundingYear: "2017",
  hoursDisplay: "Mon–Sat, 9am–6:30pm IST",
  address: {
    streetAddress: "Wework, Blue 1 Square, Udyog Vihar Phase 4 Rd, Phase IV, Sector 18",
    addressLocality: "Gurugram",
    addressRegion: "Haryana",
    postalCode: "122015",
    addressCountry: "IN",
  },
  addressDisplay: "Wework, Blue 1 Square, Udyog Vihar Phase 4 Rd, Phase IV, Sector 18, Gurugram, Haryana 122015",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Get+Visa+Services+Blue+1+Square+Udyog+Vihar+Phase+4+Gurugram",
} as const;

export const businessJsonLd = {
  "@context": "https://schema.org",
  "@type": "TravelAgency",
  "@id": `${SITE_URL}/#business`,
  name: BUSINESS.name,
  alternateName: ["Get Visa Services", "GVS"],
  description:
    "Visa consultant in Gurgaon (Udyog Vihar, Sector 18) helping Indian travellers and corporates with tourist, business, Schengen and e-Visa applications.",
  url: SITE_URL,
  logo: `${SITE_URL}/gvs-icon.png`,
  image: `${SITE_URL}/gvs-visas-on-time-banner.png`,
  parentOrganization: { "@type": "Organization", name: "Vagabond Holidays", foundingDate: BUSINESS.parentFoundingYear },
  foundingDate: BUSINESS.foundingYear,
  telephone: BUSINESS.phoneE164,
  email: BUSINESS.email,
  priceRange: "₹₹",
  currenciesAccepted: "INR",
  address: { "@type": "PostalAddress", ...BUSINESS.address },
  hasMap: BUSINESS.mapsUrl,
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "09:00",
      closes: "18:30",
    },
  ],
  areaServed: [
    { "@type": "City", name: "Gurugram" },
    { "@type": "City", name: "New Delhi" },
    { "@type": "City", name: "Noida" },
    { "@type": "City", name: "Kolkata" },
    { "@type": "Country", name: "India" },
  ],
  knowsAbout: ["Tourist visas", "Business visas", "Schengen visas", "e-Visas", "Corporate visa services"],
};

export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: BUSINESS.name,
  url: SITE_URL,
  publisher: { "@id": `${SITE_URL}/#business` },
  inLanguage: "en-IN",
};

/** JSON.stringify for a <script type="application/ld+json">, with `<` escaped (Next.js JSON-LD guide). */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
