import { Reveal } from "@/components/Reveal";

const PRESS = [
  { name: "The Tribune", src: "/press/tribune.jpg" },
  { name: "The Week", src: "/press/the-week.jpg" },
  { name: "The Wire", src: "/press/wire.svg" },
  { name: "The Eastern Herald", src: "/press/eastern-herald.png" },
];

export function AsSeenOn() {
  return (
    <section className="px-8 py-16">
      <div className="mx-auto max-w-[1200px]">
        <Reveal>
          <p className="text-center font-display text-3xl font-bold text-foreground">
            As <span className="text-accent">Seen</span> On
          </p>
        </Reveal>
        {/* Phone: logos slide right-to-left like the blog marquee. */}
        <div className="marquee relative -mx-8 mt-10 md:hidden">
          <div className="overflow-hidden py-2">
            <div className="marquee-track flex w-max" style={{ animationDuration: "20s" }}>
              {[0, 1].map((half) => (
                <div key={half} className="flex" aria-hidden={half === 1}>
                  {PRESS.map((p) => (
                    <div
                      key={p.name}
                      className="mr-6 flex h-16 w-40 shrink-0 items-center justify-center rounded-xl bg-white px-6 shadow-sm"
                    >
                      <img src={p.src} alt={half === 1 ? "" : p.name} className="max-h-8 w-auto object-contain" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-background to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-background to-transparent" />
        </div>

        {/* Desktop: static row. */}
        <div className="mt-10 hidden flex-wrap items-center justify-center gap-6 md:flex">
          {PRESS.map((p, i) => (
            <Reveal key={p.name} delay={i * 100}>
              <div className="flex h-16 w-40 items-center justify-center rounded-xl bg-white px-6 shadow-sm">
                <img src={p.src} alt={p.name} className="max-h-8 w-auto object-contain" />
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
