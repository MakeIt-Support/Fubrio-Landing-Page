"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, BadgeCheck } from "lucide-react";

function CountUp({
  end,
  decimals = 0,
  prefix = "",
  suffix = "",
}: {
  end: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") {
      setValue(end);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || started.current) return;
          started.current = true;
          const duration = 1300;
          const start = performance.now();
          const tick = (now: number) => {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(end * eased);
            if (progress < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          observer.disconnect();
        });
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [end]);

  return (
    <span ref={ref}>
      {prefix}
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
}

function pickRole(role: "project" | "partnership") {
  window.dispatchEvent(new CustomEvent("fubrio:role", { detail: role }));
  document.getElementById("contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.history.replaceState(null, "", "#contact");
}

export interface HeroStat {
  end: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  label: string;
  note: string;
}

const LIVE_PRODUCTS = [
  {
    name: "FubriOne",
    line: "AI inference router",
    note: "Your keys, one API, 8 routing aliases",
    href: "https://fubrione.xyz",
  },
  {
    name: "Deoid",
    line: "AI coding workspace",
    note: "Chat, code and publish in one tab",
    href: "https://deoid.xyz",
  },
  {
    name: "Bloom",
    line: "Discord bot",
    note: "150+ commands, free for every server",
    href: "https://bloom.fubrio.in",
  },
];

export function Hero({ stats }: { stats: HeroStat[] }) {
  return (
    <section id="top" className="relative overflow-hidden pt-[68px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: "linear-gradient(to right, rgba(237,237,231,0.045) 1px, transparent 1px)",
          backgroundSize: "calc(100% / 6) 100%",
          maskImage: "linear-gradient(to bottom, black, transparent 92%)",
          WebkitMaskImage: "linear-gradient(to bottom, black, transparent 92%)",
        }}
      />

      <div className="shell relative">
        <div className="flex items-center justify-between border-b border-line py-5">
          <span className="inline-flex items-center gap-2.5 font-mono text-[10.5px] uppercase tracking-[0.2em] text-mist">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-copper opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-copper" />
            </span>
            Software studio in India
          </span>
          <span className="hidden font-mono text-[10.5px] uppercase tracking-[0.2em] text-fog sm:block">
            Working worldwide
          </span>
        </div>

        <div className="grid items-center gap-12 pb-14 pt-12 lg:grid-cols-12 lg:gap-8 lg:pb-20 lg:pt-16">
          <div className="lg:col-span-7">
            <h1 className="display-title text-[2.85rem] leading-[0.95] sm:text-[4.3rem] lg:text-[5.2rem]">
              We build software
              <br />
              people <span className="accent-italic">keep using.</span>
            </h1>

            <p className="mt-7 max-w-xl text-[15.5px] leading-relaxed text-fog sm:text-[17px]">
              Fubrio is a software studio. We build websites, apps, AI tools, games and Discord bots for
              clients. We also build and run our own products: FubriOne, Deoid and Bloom.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => pickRole("project")} className="btn-primary px-6 py-3.5 text-sm">
                Start a project
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <a href="#work" className="btn-ghost px-6 py-3.5 text-sm">
                See our products
                <ArrowDownRight className="h-4 w-4" />
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] text-fog">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-copper" />
                Fixed scope before code
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-copper" />
                Code and accounts are yours
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-copper" />
                Reply usually within 24 hours
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="panel panel-glow p-6 sm:p-7">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-fog">Live products</p>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-copper/15 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-copper">
                  <span className="h-1.5 w-1.5 rounded-full bg-copper" />
                  In use
                </span>
              </div>

              <ul className="divide-y divide-line">
                {LIVE_PRODUCTS.map((item) => (
                  <li key={item.name}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between gap-4 py-4"
                    >
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-baseline gap-x-2">
                          <span className="font-display text-[1.2rem] font-medium tracking-[-0.03em] text-bone">
                            {item.name}
                          </span>
                          <span className="text-[12px] text-fog">{item.line}</span>
                        </span>
                        <span className="mt-1 block text-[12.5px] text-mist">{item.note}</span>
                      </span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-fog transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-copper" />
                    </a>
                  </li>
                ))}
              </ul>

              <div className="mt-2 flex items-center justify-between rounded-2xl border border-line bg-white/[0.03] px-4 py-3.5">
                <div>
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-fog">Also doing client work</p>
                  <p className="mt-0.5 text-[13px] font-medium text-bone">Websites, apps, bots, games and hosting</p>
                </div>
                <a
                  href="#work"
                  aria-label="See services"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-copper text-ink transition hover:bg-[#e07a52]"
                >
                  <ArrowDownRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
          {stats.map((stat, i) => (
            <div
              key={stat.label}
              className={`py-8 pr-4 sm:px-6 sm:first:pl-0 ${
                i % 2 === 1 ? "border-l border-line pl-5 sm:border-l" : ""
              } ${i >= 2 ? "border-t border-line sm:border-t-0" : ""} ${
                i === 2 ? "sm:border-l sm:pl-6" : ""
              } ${i === 1 ? "sm:pl-6" : ""}`}
            >
              <p className="font-display text-[2.4rem] font-medium leading-none tracking-[-0.05em] text-bone sm:text-[3rem]">
                <CountUp end={stat.end} decimals={stat.decimals} prefix={stat.prefix} suffix={stat.suffix} />
              </p>
              <p className="mt-2.5 text-[12.5px] text-fog">{stat.label}</p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-fog/60">{stat.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
