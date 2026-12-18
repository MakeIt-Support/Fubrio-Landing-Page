"use client";

import { ArrowUpRight, Code2, Plus, Sparkles } from "lucide-react";

const PILLARS = [
  {
    index: "01",
    kicker: "For businesses and teams",
    icon: Code2,
    title: "Custom software and product builds",
    lead: "Websites, apps and internal tools built around how your team actually works.",
    body: "We scope in writing, design the screens and states, then build in slices you can open and review. Fixed price for the agreed scope, and the code and accounts become yours on final payment.",
    points: [
      "Marketing sites, portals and dashboards",
      "Accounts, payments and admin areas",
      "Mobile and cross platform apps",
      "Clear scope, fixed price and written handover",
    ],
    cta: "Start a project",
    role: "project",
    side: "Client side",
  },
  {
    index: "02",
    kicker: "For builders and communities",
    icon: Sparkles,
    title: "AI tools, bots and creative technology",
    lead: "Automation, assistants and community systems that hold up under real use.",
    body: "From AI gateways and coding agents to Discord bots, games and hosting, we build the tools we wished existed and open the good ones to everyone. Bloom is free, FubriOne adds no token markup, and Deoid shows every check it runs.",
    points: [
      "AI assistants and workflow automation",
      "Discord bots and community platforms",
      "Browser games and Minecraft systems",
      "Hosting, servers and long term upkeep",
    ],
    cta: "Work with us",
    role: "partnership",
    side: "Partner side",
  },
];

function choose(role: string) {
  window.dispatchEvent(new CustomEvent("fubrio:role", { detail: role }));
  document.getElementById("contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.history.replaceState(null, "", "#contact");
}

export function Pillars() {
  return (
    <div className="mt-12 grid gap-5 lg:grid-cols-2">
      {PILLARS.map((pillar) => {
        const Icon = pillar.icon;
        return (
          <article
            key={pillar.index}
            className="panel panel-glow card-lift group flex flex-col p-7 sm:p-9"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white/[0.04] text-copper">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-fog">
                    Pillar {pillar.index}
                  </p>
                  <p className="mt-0.5 text-[13px] font-medium text-mist">{pillar.kicker}</p>
                </div>
              </div>
              <span className="font-display text-[3.4rem] font-medium leading-none tracking-[-0.06em] text-white/[0.07] transition duration-300 group-hover:text-copper/25">
                {pillar.index}
              </span>
            </div>

            <h3 className="mt-7 font-display text-[1.75rem] font-medium leading-[1.08] tracking-[-0.035em] text-bone sm:text-[2.05rem]">
              {pillar.title}
            </h3>
            <p className="mt-3 text-[15px] font-medium leading-snug text-bone/90">{pillar.lead}</p>
            <p className="mt-3 text-[14px] leading-relaxed text-fog">{pillar.body}</p>

            <ul className="mt-6 grid gap-2.5 border-t border-line pt-6">
              {pillar.points.map((point) => (
                <li key={point} className="flex items-center gap-2.5 text-[13.5px] text-mist">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-copper/40 bg-copper/10 text-copper">
                    <Plus className="h-3 w-3" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => choose(pillar.role)}
                className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-bone transition group-hover:text-copper"
              >
                {pillar.cta}
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </button>
              <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-fog">{pillar.side}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}
