import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/countries", label: "Countries" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

export function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 h-[68px] border-b border-white/10 bg-nav-surface/92 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-4 md:px-8">
        <Link href="/" className="flex shrink-0 items-center">
          {/* White-on-transparent lockup, so it sits directly on the maroon bar —
              no white disc behind it, which would hide it. */}
          {/* shrink-0 keeps flex from squeezing the box narrower than the lockup's
              aspect, which would letterbox it via object-contain. */}
          <img src="/gvs-logo.png" alt="Get Visa Services" className="h-12 w-auto shrink-0 object-contain sm:h-13" />
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="nav-link text-sm font-medium text-white">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 md:gap-3">
          <ThemeToggle />
          <Link
            href="/contact"
            className="whitespace-nowrap rounded-btn bg-[linear-gradient(135deg,var(--gradient-cta-start),var(--gradient-cta-end))] px-3 py-2 text-[13px] font-semibold text-white transition-[filter,transform] duration-200 hover:brightness-110 active:scale-[0.98] md:px-5 md:text-sm"
          >
            <span className="md:hidden">Free Consultation</span>
            <span className="hidden md:inline">Get Free Consultation</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
