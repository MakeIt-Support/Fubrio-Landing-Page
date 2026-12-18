"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Discovery",
    focus: "Written from the start",
    text: "We start with the problem, not the stack. A short call and a written brief cover what the product does on its worst day, who uses it, what already exists and what is explicitly out of scope.",
    outputs: ["Written brief", "Risks and unknowns", "Rough budget range"],
  },
  {
    number: "02",
    title: "Scope and plan",
    focus: "Fixed before code",
    text: "You get a fixed scope, fixed price and a delivery plan before any code is written. Screens, states, data, integrations and approvals each get a name against them, so nothing waits on a decision nobody made.",
    outputs: ["Fixed price", "Screen and data plan", "Delivery slices"],
  },
  {
    number: "03",
    title: "Design and build",
    focus: "In the open",
    text: "We design and build in short slices you can open and review. Empty, loading and error states are part of the work, not an afterthought, and progress stays visible on a shared board the whole time.",
    outputs: ["Clickable screens", "Working builds", "Weekly review"],
  },
  {
    number: "04",
    title: "Launch and handover",
    focus: "Yours to keep",
    text: "We test on real devices, set up analytics and deploy. On final payment the code and accounts transfer to you, with a README, a walkthrough recording and a written handover pack.",
    outputs: ["Production deploy", "Walkthrough recording", "Ownership transfer"],
  },
  {
    number: "05",
    title: "Maintain and scale",
    focus: "Long term",
    text: "Software needs someone to call when it breaks. We stay on for fixes, updates and the next round of features, or hand your team everything they need to run it alone.",
    outputs: ["Support retainer", "Feature roadmap", "Performance reviews"],
  },
];

export function Process() {
  const [active, setActive] = useState(0);
  const step = STEPS[active];

  const next = () => setActive((current) => (current + 1) % STEPS.length);

  return (
    <div className="mt-12 grid gap-6 lg:grid-cols-12 lg:gap-8">
      <div className="lg:col-span-5">
        <div role="tablist" aria-label="How we work" className="flex flex-col gap-2">
          {STEPS.map((item, i) => {
            const selected = i === active;
            return (
              <button
                key={item.number}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="process-panel"
                onClick={() => setActive(i)}
                className={`group flex w-full items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-left transition duration-200 ${
                  selected
                    ? "border-copper/60 bg-copper/[0.08]"
                    : "border-line bg-coal/50 hover:border-white/20 hover:bg-white/[0.03]"
                }`}
              >
                <span className="flex items-center gap-4">
                  <span
                    className={`font-mono text-[11px] tracking-[0.1em] ${
                      selected ? "text-copper" : "text-fog"
                    }`}
                  >
                    {item.number}
                  </span>
                  <span>
                    <span
                      className={`block font-display text-[1.15rem] font-medium tracking-[-0.025em] ${
                        selected ? "text-bone" : "text-mist"
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-[11.5px] text-fog">{item.focus}</span>
                  </span>
                </span>
                <span
                  className={`h-1.5 w-1.5 rounded-full transition ${
                    selected ? "bg-copper" : "bg-white/10 group-hover:bg-white/30"
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-7">
        <div
          id="process-panel"
          role="tabpanel"
          className="panel panel-glow flex h-full flex-col justify-between p-7 sm:p-9"
        >
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-copper">
                  Step {step.number}
                </p>
                <p className="mt-1 text-[12px] text-fog">{step.focus}</p>
              </div>
              <span className="font-display text-[4.2rem] font-medium leading-none tracking-[-0.07em] text-white/[0.06]">
                {step.number}
              </span>
            </div>

            <h3 className="mt-6 font-display text-[1.9rem] font-medium leading-[1.05] tracking-[-0.035em] text-bone sm:text-[2.35rem]">
              {step.title}
            </h3>
            <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-fog">{step.text}</p>
          </div>

          <div className="mt-8">
            <div className="flex flex-wrap gap-2">
              {step.outputs.map((output) => (
                <span
                  key={output}
                  className="rounded-full border border-line bg-white/[0.03] px-3.5 py-1.5 text-[12px] text-mist"
                >
                  {output}
                </span>
              ))}
            </div>

            <div className="mt-7 flex items-center justify-between border-t border-line pt-5">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {STEPS.map((item, i) => (
                  <button
                    key={item.number}
                    type="button"
                    tabIndex={-1}
                    onClick={() => setActive(i)}
                    className={`h-1.5 rounded-full transition-all ${
                      i === active ? "w-7 bg-copper" : "w-3 bg-white/10 hover:bg-white/25"
                    }`}
                    aria-label={`Go to step ${item.number}`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={next}
                className="inline-flex items-center gap-2 text-[13px] font-semibold text-bone transition hover:text-copper"
              >
                {active === STEPS.length - 1 ? "Back to step 01" : "Next step"}
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
