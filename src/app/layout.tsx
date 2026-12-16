import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/contexts/theme-context";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { SITE_URL, businessJsonLd, websiteJsonLd, jsonLdString } from "@/lib/business";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-playfair",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-jakarta",
});

const HOME_TITLE = "Visa Consultant in Gurgaon | GVS – Get Visa Services";
const HOME_DESCRIPTION =
  "GVS is a visa consultant in Gurgaon (Udyog Vihar, Sector 18) helping Indian travellers and corporates with tourist, business, Schengen and e-Visas for 40+ countries. Free consultation.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_TITLE,
    template: "%s | GVS – Get Visa Services",
  },
  description: HOME_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "GVS – Get Visa Services",
    locale: "en_IN",
    url: "/",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [{ url: "/gvs-visas-on-time-banner.png", width: 1088, height: 371, alt: "GVS – Visas On Time, Guaranteed" }],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: ["/gvs-visas-on-time-banner.png"],
  },
  robots: { index: true, follow: true },
};

const noFlashThemeScript = `(function(){try{var t=localStorage.getItem('gvs-theme')||'light';document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashThemeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(businessJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(websiteJsonLd) }} />
      </head>
      <body className="font-body">
        <ThemeProvider>
          <Nav />
          <main className="pt-[68px]">{children}</main>
          <Footer />
          <WhatsAppButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
