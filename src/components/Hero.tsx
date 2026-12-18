"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, BadgeCheck, Check } from "lucide-react";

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

export function Hero({ stats }: { stats: HeroStat[] }) {
  return (
    <section id="top" className="relative overflow-hidden pt-[68px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(237,237,231,0.045) 1px, transparent 1px)",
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
            Independent software studio
          </span>
          <span className="hidden font-mono text-[10.5px] uppercase tracking-[0.2em] text-fog sm:block">
            India / Working worldwide
          </span>
        </div>

        <div className="grid items-center gap-12 pb-14 pt-12 lg:grid-cols-12 lg:gap-8 lg:pb-20 lg:pt-16">
          <div className="lg:col-span-7">
            <h1 className="display-title text-[2.85rem] leading-[0.95] sm:text-[4.3rem] lg:text-[5.2rem]">
              Software, products,
              <br />
              and the occasional
              <br />
              <span className="accent-italic">strange</span> experiment.
            </h1>

            <p className="mt-7 max-w-xl text-[15.5px] leading-relaxed text-fog sm:text-[17px]">
              Fubrio is a small studio in India. We design and build websites, apps, games, Discord bots and
              AI tools for clients, then stick around to look after them. Our own products, FubriOne, Deoid and
              Bloom, are live and free to try.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => pickRole("project")} className="btn-primary px-6 py-3.5 text-sm">
                Start a project
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <a href="#work" className="btn-ghost px-6 py-3.5 text-sm">
                See what we built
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
                Written handover
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-copper" />
                We answer our own inbox
              </span>
            </div>
          </div>

          <div className="relative lg:col-span-5">
            <div className="relative mx-auto h-[390px] w-full max-w-[430px] sm:h-[420px]">
              <div
                className="absolute left-1 top-14 w-[88%] animate-drift rounded-[1.4rem] border border-line bg-graphite/80 p-5"
                style={{ ["--rot" as string]: "-5deg", animationDelay: "1.2s" }}
                aria-hidden="true"
              >
                <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-fog">Also live</p>
                <p className="mt-2 font-display text-xl tracking-[-0.03em] text-mist">Bloom for Discord</p>
                <p className="mt-1 text-[12px] text-fog">Free bot, 150+ slash commands</p>
                <div className="mt-4 flex gap-2">
                  <span className="rounded-full border border-line px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-fog">
                    Community
                  </span>
                  <span className="rounded-full border border-line px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-fog">
                    Free
                  </span>
                </div>
              </div>

              <div
                className="absolute right-0 top-[64px] z-10 w-[94%] animate-drift rounded-[1.5rem] border border-white/15 bg-coal p-6 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] sm:top-[72px]"
                style={{ ["--rot" as string]: "2.5deg" }}
              >
                <div className="flex items-center justify-between border-b border-line pb-4">
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-fog">Release sheet</span>
                  <span className="rounded-full bg-copper/15 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-copper">
                    Build 026
                  </span>
                </div>

                <dl className="divide-y divide-line text-[13px]">
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="text-fog">Product</dt>
                    <dd className="text-right">
                      <span className="block font-medium text-bone">Deoid</span>
                      <span className="block text-[11.5px] text-fog">AI development workspace</span>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="text-fog">Stack</dt>
                    <dd className="text-right">
                      <span className="block font-medium text-bone">Next.js and TypeScript</span>
                      <span className="block text-[11.5px] text-fog">esbuild and Postgres</span>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="text-fog">Shipped</dt>
                    <dd className="text-right font-medium text-bone">Real files and checks</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="text-fog">Handover</dt>
                    <dd className="text-right font-medium text-bone">Code and accounts</dd>
                  </div>
                </dl>

                <div className="mt-2 flex items-center justify-between rounded-2xl border border-line bg-white/[0.03] px-4 py-3.5">
                  <div>
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-fog">Status</p>
                    <p className="mt-0.5 text-[13px] font-medium text-bone">Live and maintained</p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-copper text-ink">
                    <Check className="h-4 w-4" />
                  </span>
                </div>
              </div>

              <div
                className="absolute left-0 top-0 z-30 animate-drift rounded-2xl border border-white/15 bg-bone px-4 py-3.5 text-ink shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]"
                style={{ ["--rot" as string]: "-3deg", animationDelay: "0.5s" }}
              >
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink/55">Avg. first reply</p>
                <p className="mt-0.5 font-display text-2xl font-semibold tracking-[-0.04em]">Under 24h</p>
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
