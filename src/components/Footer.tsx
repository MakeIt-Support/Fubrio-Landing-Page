"use client";

import { useState } from "react";
import { ArrowRight, ArrowUp, Check, Loader2 } from "lucide-react";
import { Logo } from "./Logo";
import { getBrowserSupabase } from "@/lib/supabase";

const COLUMNS = [
  {
    title: "Explore",
    links: [
      { label: "What we do", href: "#services" },
      { label: "How we work", href: "#process" },
      { label: "Products and services", href: "#work" },
      { label: "Journal", href: "#journal" },
      { label: "About Fubrio", href: "#about" },
      { label: "Contact", href: "#contact" },
    ],
  },
  {
    title: "Ecosystem",
    links: [
      { label: "Fubrio", href: "https://fubrio.in" },
      { label: "FubriOne", href: "https://fubrione.xyz" },
      { label: "Deoid", href: "https://deoid.xyz" },
      { label: "Bloom", href: "https://bloom.fubrio.in" },
      { label: "Discord community", href: "https://discord.gg/UmcWh4VdGK" },
    ],
  },
];

export function Footer() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "duplicate" | "error">("idle");

  const subscribe = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setState("error");
      return;
    }
    const supabase = getBrowserSupabase();
    if (!supabase) {
      setState("error");
      return;
    }
    setState("loading");
    const { error } = await supabase.from("subscribers").insert({ email: value });
    if (!error) {
      setState("done");
      setEmail("");
      return;
    }
    if (error.code === "23505") {
      setState("duplicate");
      return;
    }
    setState("error");
  };

  return (
    <footer className="relative mt-8 border-t border-line bg-coal/40">
      <div className="shell">
        <div className="grid gap-10 py-14 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <a href="#top" aria-label="Fubrio home" className="inline-block">
              <Logo />
            </a>
            <p className="mt-5 max-w-sm text-[13.5px] leading-relaxed text-fog">
              Fubrio is an independent software studio and digital technology company. We build websites, apps,
              games, Discord bots and AI tools for clients, and we run our own products: FubriOne, Deoid and
              Bloom.
            </p>
            <p className="mt-5 font-mono text-[9.5px] uppercase tracking-[0.18em] text-fog">
              Founded by K Nithin. Built by hand in India.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.title} className="lg:col-span-2">
              <p className="eyebrow border-b border-line pb-2.5">{column.title}</p>
              <ul className="mt-3.5 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {column.title === "Ecosystem" ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[13px] text-fog transition hover:text-bone"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <a href={link.href} className="text-[13px] text-fog transition hover:text-bone">
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="lg:col-span-3">
            <p className="eyebrow border-b border-line pb-2.5">The monthly letter</p>
            <p className="mt-3.5 text-[13px] leading-relaxed text-fog">
              One email a month with what shipped, what broke and what we learned.
            </p>

            {state === "done" ? (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-copper/35 bg-copper/10 px-4 py-3.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-copper text-ink">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <p className="text-[12.5px] text-mist">You are on the list. See you next month.</p>
              </div>
            ) : (
              <form onSubmit={subscribe} className="mt-4" noValidate>
                <div className="flex items-center gap-2 border-b border-white/15 pb-2 transition focus-within:border-copper">
                  <label htmlFor="newsletter-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (state !== "loading") setState("idle");
                    }}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="h-9 w-full bg-transparent text-[13.5px] text-bone placeholder:text-fog/50 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={state === "loading"}
                    aria-label="Subscribe"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bone text-ink transition hover:bg-white disabled:opacity-60"
                  >
                    {state === "loading" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {(state === "duplicate" || state === "error") && (
                  <p role="status" className="mt-2.5 text-[11.5px] text-copper">
                    {state === "duplicate"
                      ? "You are already subscribed with this email."
                      : "Enter a valid email address to subscribe."}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-line py-6 sm:flex-row sm:items-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog">
            &copy; {new Date().getFullYear()} Fubrio. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <a
              href="https://discord.gg/UmcWh4VdGK"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog transition hover:text-bone"
            >
              Discord
            </a>
            <a
              href="https://www.linkedin.com/in/nithin-k-b8082a424"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog transition hover:text-bone"
            >
              LinkedIn
            </a>
            <a
              href="https://www.instagram.com/wassup1t/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog transition hover:text-bone"
            >
              Instagram
            </a>
            <a
              href="mailto:hello@fubrio.in"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog transition hover:text-bone"
            >
              Email
            </a>
            <a
              href="#top"
              aria-label="Back to top"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-mist transition hover:border-white/25 hover:text-bone"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
