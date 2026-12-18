const ITEMS = [
  "Websites and web apps",
  "Mobile apps",
  "AI tools",
  "Discord bots",
  "Games",
  "Hosting and servers",
  "Design and branding",
  "Maintenance",
];

export function Marquee() {
  return (
    <div className="marquee-mask relative overflow-hidden border-y border-line bg-coal/50 py-4">
      <div className="flex w-max animate-marquee items-center">
        {[0, 1].map((copy) => (
          <div
            key={copy}
            className="flex items-center"
            aria-hidden={copy === 1 ? "true" : undefined}
          >
            {ITEMS.map((item) => (
              <span key={`${copy}-${item}`} className="flex items-center">
                <span className="px-6 font-display text-[15px] font-medium tracking-[-0.01em] text-mist sm:text-base">
                  {item}
                </span>
                <span className="h-1.5 w-1.5 rotate-45 bg-copper/80" aria-hidden="true" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
