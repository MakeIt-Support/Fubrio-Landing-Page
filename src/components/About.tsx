import { Compass, Crosshair } from "lucide-react";

const VALUES = [
  {
    number: "01",
    title: "Scope before code",
    text: "A fixed price and written scope before anything starts. If the scope changes, we quote the change rather than hiding it.",
  },
  {
    number: "02",
    title: "Own the whole outcome",
    text: "Design, build, launch and upkeep sit with the same small team. Nothing important gets handed to strangers.",
  },
  {
    number: "03",
    title: "Build to be maintained",
    text: "The README is the on call engineer. We write documentation before launch, not after the first incident.",
  },
  {
    number: "04",
    title: "Stay curious",
    text: "Games, bots, AI gateways and strange experiments keep the bench sharp. The good ones become products anyone can use.",
  },
];

export function About() {
  return (
    <div className="mt-10">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="panel p-8 sm:p-10">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white/[0.04] text-copper">
            <Crosshair className="h-[18px] w-[18px]" />
          </span>
          <p className="mt-6 font-mono text-[9.5px] uppercase tracking-[0.2em] text-copper">Our mission</p>
          <h3 className="mt-3 font-display text-[1.7rem] font-medium leading-[1.1] tracking-[-0.035em] text-bone sm:text-[2rem]">
            Build useful, beautiful and accessible software, then look after it.
          </h3>
          <p className="mt-4 text-[14.5px] leading-relaxed text-fog">
            Fubrio is a digital technology and creative ecosystem founded by K Nithin and headquartered in India.
            We design and build web products for clients, and we run our own: Bloom, a free Discord bot; FubriOne,
            an AI model gateway; and Deoid, an AI development workspace. Everything is built in the open, and the
            website itself is part of the product.
          </p>
        </div>

        <div className="panel panel-glow p-8 sm:p-10">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white/[0.04] text-copper">
            <Compass className="h-[18px] w-[18px]" />
          </span>
          <p className="mt-6 font-mono text-[9.5px] uppercase tracking-[0.2em] text-copper">Our vision</p>
          <h3 className="mt-3 font-display text-[1.7rem] font-medium leading-[1.1] tracking-[-0.035em] text-bone sm:text-[2rem]">
            A small studio whose software people keep using.
          </h3>
          <p className="mt-4 text-[14.5px] leading-relaxed text-fog">
            We want Fubrio to be the place clients return to for the next build because the last one still works
            two years later. For builders, we want our products to stay free where they can, honest about limits,
            and useful on day one. Good tools should earn trust, not attention.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-px overflow-hidden rounded-[1.6rem] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {VALUES.map((value) => (
          <article key={value.number} className="group bg-coal p-7 transition duration-300 hover:bg-graphite">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] tracking-[0.16em] text-copper">{value.number}</span>
              <span className="h-px w-8 bg-white/10 transition-all duration-300 group-hover:w-12 group-hover:bg-copper/70" />
            </div>
            <h3 className="mt-8 font-display text-[1.25rem] font-medium leading-[1.15] tracking-[-0.025em] text-bone">
              {value.title}
            </h3>
            <p className="mt-3 text-[13.5px] leading-relaxed text-fog">{value.text}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
