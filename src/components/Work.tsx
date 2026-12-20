"use client";

import { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import type { Product, Service } from "@/lib/types";
import { Modal } from "./Modal";

function Monogram({ name }: { name: string }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.09] to-white/[0.02] font-display text-[16px] font-medium tracking-[-0.03em] text-bone"
      aria-hidden="true"
    >
      {letters}
    </span>
  );
}

function ProductCard({ product }: { product: Product }) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Monogram name={product.name} />
          <div className="min-w-0">
            <h3 className="font-display text-[1.25rem] font-medium leading-tight tracking-[-0.025em] text-bone">
              {product.name}
            </h3>
            <p className="mt-1 text-[12px] text-fog">{product.tags.join(" / ")}</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-copper/40 bg-copper/10 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-copper">
          <span className="h-1.5 w-1.5 rounded-full bg-copper" />
          {product.status}
        </span>
      </div>

      <p className="mt-5 text-[15px] font-medium leading-snug text-bone/90">{product.tagline}</p>
      <p className="mt-2.5 line-clamp-4 text-[13.5px] leading-relaxed text-fog">{product.description}</p>

      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line">
        <div className="bg-coal px-4 py-3.5">
          <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-fog">{product.statOneLabel}</dt>
          <dd className="mt-1 font-display text-[1.45rem] font-medium leading-none tracking-[-0.04em] text-bone">
            {product.statOneValue}
          </dd>
        </div>
        <div className="bg-coal px-4 py-3.5">
          <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-fog">{product.statTwoLabel}</dt>
          <dd className="mt-1 font-display text-[1.45rem] font-medium leading-none tracking-[-0.04em] text-bone">
            {product.statTwoValue}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {product.technologies.map((tech) => (
          <span key={tech} className="rounded-full border border-line px-2.5 py-1 text-[11px] text-fog">
            {tech}
          </span>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
        <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-fog">Built and run by Fubrio</span>
        {product.link ? (
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-mist transition group-hover:text-copper">
            Visit product
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        ) : null}
      </div>
    </>
  );

  if (!product.link) {
    return <article className="panel p-6">{inner}</article>;
  }

  return (
    <a
      href={product.link}
      target="_blank"
      rel="noopener noreferrer"
      className="panel card-lift group block p-6"
      aria-label={`${product.name}, opens in a new tab`}
    >
      {inner}
    </a>
  );
}

function ServiceList({ services }: { services: Service[] }) {
  const groups: { category: string; items: Service[] }[] = [];
  services.forEach((service) => {
    const existing = groups.find((group) => group.category === service.category);
    if (existing) existing.items.push(service);
    else groups.push({ category: service.category, items: [service] });
  });

  return (
    <div className="grid gap-4">
      {groups.map((group) => (
        <section key={group.category} className="overflow-hidden rounded-2xl border border-line bg-coal/60">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5 sm:px-6">
            <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-copper">{group.category}</h3>
            <span className="font-mono text-[10px] text-fog">
              {group.items.length} {group.items.length === 1 ? "service" : "services"}
            </span>
          </div>
          <ul className="divide-y divide-line">
            {group.items.map((service) => (
              <li key={service.id} className="px-5 py-5 sm:px-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                  <div className="sm:max-w-[46%]">
                    <h4 className="font-display text-[1.2rem] font-medium leading-tight tracking-[-0.025em] text-bone">
                      {service.name}
                    </h4>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-fog">{service.summary}</p>
                  </div>
                  <ul className="flex flex-wrap gap-1.5 sm:max-w-[52%] sm:justify-end">
                    {service.deliverables.map((item) => (
                      <li
                        key={item}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.02] px-2.5 py-1 text-[11.5px] text-mist"
                      >
                        <Check className="h-3 w-3 shrink-0 text-copper" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function openContact(role: "project" | "partnership") {
  window.dispatchEvent(new CustomEvent("fubrio:role", { detail: role }));
  document.getElementById("contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.history.replaceState(null, "", "#contact");
}

export function Work({ products, services }: { products: Product[]; services: Service[] }) {
  const [tab, setTab] = useState<"products" | "services">("products");
  const [open, setOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          className="inline-flex rounded-full border border-line bg-coal/70 p-1"
          role="tablist"
          aria-label="Work type"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "products"}
            onClick={() => setTab("products")}
            className={`rounded-full px-5 py-2 text-[13px] font-semibold transition ${
              tab === "products" ? "bg-bone text-ink" : "text-fog hover:text-bone"
            }`}
          >
            Products <span className="ml-1 font-mono text-[10px] opacity-60">{products.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "services"}
            onClick={() => setTab("services")}
            className={`rounded-full px-5 py-2 text-[13px] font-semibold transition ${
              tab === "services" ? "bg-bone text-ink" : "text-fog hover:text-bone"
            }`}
          >
            Services <span className="ml-1 font-mono text-[10px] opacity-60">{services.length}</span>
          </button>
        </div>

        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-fog">
          {tab === "products" ? "Products we own and run" : "What we can build for you"}
        </p>
      </div>

      {tab === "products" ? (
        <>
          <div className="mt-7 grid gap-4 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-line bg-coal/50 px-6 py-5 sm:flex-row">
            <p className="text-[13px] text-fog">
              <span className="font-medium text-bone">Three products, one studio.</span> Each one started as a
              tool we needed, then opened to everyone.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setServicesOpen(true)} className="btn-ghost shrink-0 px-4 py-2.5 text-[13px]">
                Services we offer
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setOpen(true)} className="btn-primary shrink-0">
                Product details
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] text-fog">
              {services.length} services, grouped by type. Every service is scoped and priced in writing first.
            </p>
            <button type="button" onClick={() => setServicesOpen(true)} className="btn-ghost shrink-0 px-4 py-2 text-[12px]">
              Open full services list
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4">
            <ServiceList services={services} />
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-line bg-coal/50 px-6 py-5 sm:flex-row">
            <p className="text-[13px] text-fog">
              Most projects start as one thing and end up as three. Tell us the problem and we will scope the
              right mix.
            </p>
            <button type="button" onClick={() => openContact("project")} className="btn-primary shrink-0">
              Start a project
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        eyebrow="Products we own and run"
        title="Our products, built and run by Fubrio"
        wide
      >
        <div className="grid gap-4">
          {products.map((product) => (
            <article key={product.id} className="rounded-2xl border border-line bg-white/[0.02] p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="flex items-start gap-3">
                  <Monogram name={product.name} />
                  <div>
                    <h3 className="font-display text-[1.4rem] font-medium leading-tight tracking-[-0.03em] text-bone">
                      {product.name}
                    </h3>
                    <p className="mt-1 text-[12.5px] text-fog">{product.tags.join(" / ")}</p>
                  </div>
                </div>
                {product.link ? (
                  <a
                    href={product.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost shrink-0 px-4 py-2 text-[12px]"
                  >
                    Visit {product.name}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </div>
              <p className="mt-4 text-[14px] font-medium text-bone/90">{product.tagline}</p>
              <p className="mt-2 text-[13.5px] leading-relaxed text-fog">{product.description}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {product.technologies.map((tech) => (
                  <span key={tech} className="rounded-full border border-line px-2.5 py-1 text-[11px] text-mist">
                    {tech}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
        <p className="mt-6 text-[12px] text-fog">
          Products are free to try unless stated on their own site. Client projects are scoped and priced in
          writing before work starts.
        </p>
      </Modal>

      <Modal
        open={servicesOpen}
        onClose={() => setServicesOpen(false)}
        eyebrow="Services we offer"
        title="Everything we can build for you"
        wide
      >
        <p className="mb-4 max-w-2xl text-[13.5px] leading-relaxed text-fog">
          Pick what fits your project, or mix a few. We scope the work in writing with a fixed price before any code
          is written.
        </p>
        <ServiceList services={services} />
        <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-line bg-white/[0.02] px-5 py-4 sm:flex-row">
          <p className="text-[12.5px] text-fog">Not sure which service you need? Describe the problem and we will point you to the right one.</p>
          <button
            type="button"
            onClick={() => {
              setServicesOpen(false);
              openContact("project");
            }}
            className="btn-primary shrink-0 px-4 py-2.5 text-[12.5px]"
          >
            Start a project
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </Modal>
    </div>
  );
}
