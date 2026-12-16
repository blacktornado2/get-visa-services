import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How GVS - Get Visa Services collects, uses, and protects your personal information.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy Policy | GVS",
    description: "How GVS - Get Visa Services collects, uses, and protects your personal information.",
    url: "/privacy",
  },
};

const h2 = "font-display text-2xl font-bold text-foreground";
const list = "mt-3 list-disc space-y-1 pl-5";

export default function PrivacyPage() {
  return (
    <>
      <section className="bg-[linear-gradient(135deg,var(--gradient-hero-start),var(--gradient-hero-end))] px-8 py-[140px] pb-[72px] text-white">
        <div className="mx-auto max-w-[1200px]">
          <p className="text-sm text-white/70">Home / Privacy Policy</p>
          <h1 className="mt-4 font-display text-5xl font-bold">Privacy Policy</h1>
          <p className="mt-4 max-w-xl text-white/80">Last updated 16 December 2026.</p>
        </div>
      </section>

      <section className="mx-auto max-w-[800px] px-8 py-[100px]">
        <div className="space-y-10 text-foreground-secondary">
          <div>
            <p>
              At <strong className="text-foreground">GVS – Get Visa Services</strong>, we respect your privacy and are
              committed to protecting your personal information. This Privacy Policy explains how we collect, use,
              store, and protect your information when you visit our website, contact us, or use our visa assistance
              services.
            </p>
          </div>

          <div>
            <h2 className={h2}>1. About Get Visa Services</h2>
            <p className="mt-3 font-semibold text-foreground">
              Get Visa Services (GVS) is a privately operated visa consultancy and assistance company. We are not a
              government website, government agency, embassy, consulate, or immigration authority.
            </p>
            <p className="mt-3">
              We are an independent private service provider offering visa consultation, documentation assistance,
              application support, and related travel services.
            </p>
            <p className="mt-3">
              Our services are provided on a professional fee basis, which will be communicated to customers before
              proceeding.
            </p>
          </div>

          <div>
            <h2 className={h2}>2. Information We Collect</h2>
            <p className="mt-3">To provide our visa assistance services, we may collect the following information:</p>
            <ul className={list}>
              <li>Full name, residential address, email address, and contact number.</li>
              <li>Date of birth and gender, where required for visa applications.</li>
              <li>Passport details and photographs.</li>
              <li>Travel history, itinerary, and accommodation details, where applicable.</li>
              <li>Supporting documents required by the relevant embassy or consulate.</li>
              <li>Payment and transaction details related to our services.</li>
              <li>
                Other information voluntarily provided by customers through our website, email, phone, or WhatsApp.
              </li>
            </ul>
            <p className="mt-3">
              We collect only the information reasonably required to provide our services and fulfil applicable
              documentation requirements.
            </p>
          </div>

          <div>
            <h2 className={h2}>3. How We Collect Information</h2>
            <p className="mt-3">We may collect personal information through:</p>
            <ul className={list}>
              <li>Website enquiry and contact forms.</li>
              <li>Visa application and consultation forms.</li>
              <li>Phone calls and WhatsApp conversations.</li>
              <li>Email communication.</li>
              <li>In-person meetings and document submissions.</li>
              <li>Information voluntarily shared by customers or authorised representatives.</li>
            </ul>
          </div>

          <div>
            <h2 className={h2}>4. How We Use Your Information</h2>
            <p className="mt-3">We use the information collected for the following purposes:</p>
            <ul className={list}>
              <li>To respond to visa-related enquiries.</li>
              <li>To provide visa consultation and documentation assistance.</li>
              <li>To review and prepare visa application documents.</li>
              <li>
                To coordinate with relevant embassies, consulates, authorised service providers, and other parties
                involved in the application process.
              </li>
              <li>To communicate application updates and service-related information.</li>
              <li>To process payments and maintain business records.</li>
              <li>To improve our website, customer experience, and services.</li>
              <li>To respond to customer enquiries and provide requested information about our services.</li>
            </ul>
            <p className="mt-3">We do not sell or rent customers&apos; personal information to third parties.</p>
          </div>

          <div>
            <h2 className={h2}>5. Sharing of Personal Information</h2>
            <p className="mt-3">
              We may share relevant personal information only when necessary to provide our services, including with:
            </p>
            <ul className={list}>
              <li>Embassies and consulates.</li>
              <li>Authorised visa application centres.</li>
              <li>Airlines, hotels, travel partners, and service providers, where relevant.</li>
              <li>Payment processing providers.</li>
              <li>Website analytics and advertising service providers.</li>
              <li>Government or regulatory authorities when legally required.</li>
            </ul>
            <p className="mt-3">We do not sell, trade, or commercially rent personal information to third parties.</p>
          </div>

          <div>
            <h2 className={h2}>6. Data Security</h2>
            <p className="mt-3">
              We take reasonable technical and organisational measures to protect personal information against
              unauthorised access, disclosure, alteration, loss, or misuse.
            </p>
            <p className="mt-3">
              Access to customer information is restricted to authorised personnel and service providers who require
              it for legitimate business purposes.
            </p>
          </div>

          <div>
            <h2 className={h2}>7. Data Retention</h2>
            <p className="mt-3">
              We retain personal information only for as long as necessary to provide our services, fulfil legal and
              regulatory obligations, resolve disputes, and maintain business records.
            </p>
            <p className="mt-3">
              Once the information is no longer required, we take reasonable steps to securely delete or dispose of
              it, subject to applicable legal requirements.
            </p>
          </div>

          <div>
            <h2 className={h2}>8. Your Privacy Rights</h2>
            <p className="mt-3">You may contact us to:</p>
            <ul className={list}>
              <li>Request information about the personal data we hold.</li>
              <li>Request correction of inaccurate information.</li>
              <li>
                Request deletion of personal information, subject to applicable legal and record-retention
                requirements.
              </li>
              <li>Withdraw consent for optional marketing communications.</li>
              <li>Raise concerns about how your personal information is being used.</li>
            </ul>
          </div>

          <div>
            <h2 className={h2}>9. Third-Party Websites</h2>
            <p className="mt-3">
              Our website may contain links to third-party websites, including embassy websites, government portals,
              payment platforms, and other service providers.
            </p>
            <p className="mt-3">
              We are not responsible for the privacy practices, policies, or content of external websites. We
              encourage users to review their respective privacy policies.
            </p>
          </div>

          <div>
            <h2 className={h2}>10. Changes to This Privacy Policy</h2>
            <p className="mt-3">
              GVS reserves the right to update or modify this Privacy Policy from time to time. Any changes will be
              published on this page along with the updated revision date.
            </p>
          </div>

          <div>
            <h2 className={h2}>11. Contact Us</h2>
            <p className="mt-3">
              If you have any questions, concerns, or requests regarding this Privacy Policy or the handling of your
              personal information, please contact us:
            </p>
            <ul className="mt-3 space-y-1">
              <li>
                <strong className="text-foreground">Email:</strong>{" "}
                <a href="mailto:mktg.getvisaservices@gmail.com" className="break-all font-semibold text-accent">
                  mktg.getvisaservices@gmail.com
                </a>
              </li>
              <li>
                <strong className="text-foreground">Phone:</strong>{" "}
                <a href="tel:+919810545760" className="font-semibold text-accent">
                  +91 98105 45760
                </a>
              </li>
              <li>
                <strong className="text-foreground">Location:</strong> Blue 1 Square, Phase IV, Udyog Vihar, Sector
                18, Gurugram, Haryana 122015
              </li>
            </ul>
            <p className="mt-6 font-semibold text-foreground">
              Get Visa Services is an independent private visa consultancy and assistance company. We are not
              affiliated with or operated by any government authority, embassy, or consulate.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
