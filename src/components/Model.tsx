import { Building2, Handshake, Users } from "lucide-react";

export function Model() {
  return (
    <div className="mt-12 grid gap-4 lg:grid-cols-3">
      <article className="panel flex flex-col p-7 sm:p-8">
        <div className="flex items-center justify-between">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white/[0.04] text-copper">
            <Building2 className="h-[18px] w-[18px]" />
          </span>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-fog">Founders and teams</span>
        </div>
        <h3 className="mt-6 font-display text-[1.5rem] font-medium leading-[1.1] tracking-[-0.03em] text-bone">
          Businesses that need software built right
        </h3>
        <p className="mt-3 text-[14px] leading-relaxed text-fog">
          You have a product, an operation or an idea that needs a real build team. We plug in, scope the work in
          writing and ship slices you can use while the rest is still in progress.
        </p>
        <ul className="mt-6 space-y-2 border-t border-line pt-5 text-[13px] text-mist">
          <li>Fixed scope and fixed price</li>
          <li>Direct line to the people building</li>
          <li>Code and accounts transfer to you</li>
        </ul>
      </article>

      <article className="panel panel-glow flex flex-col border-copper/35 bg-gradient-to-b from-copper/[0.12] to-coal p-7 sm:p-8">
        <div className="flex items-center justify-between">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-copper/40 bg-copper/15 text-copper">
            <Handshake className="h-[18px] w-[18px]" />
          </span>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-copper">The Fubrio way</span>
        </div>
        <h3 className="mt-6 font-display text-[1.7rem] font-medium leading-[1.05] tracking-[-0.035em] text-bone">
          One team from brief to upkeep.
        </h3>
        <p className="mt-3 text-[14px] leading-relaxed text-mist">
          No account managers and no handoff layer. The people who scope the work are the people who build it and
          answer the email. We write the scope, build in slices, test on real devices and stay on after launch.
        </p>
        <div className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line text-center">
          {[
            { value: "1", label: "Owner per project" },
            { value: "24h", label: "First reply" },
            { value: "0", label: "Hidden fees" },
          ].map((item) => (
            <div key={item.label} className="bg-coal px-2 py-3.5">
              <p className="font-display text-[1.35rem] font-medium leading-none tracking-[-0.04em] text-bone">
                {item.value}
              </p>
              <p className="mt-1.5 font-mono text-[8.5px] uppercase tracking-[0.12em] text-fog">{item.label}</p>
            </div>
          ))}
        </div>
      </article>

      <article className="panel flex flex-col p-7 sm:p-8">
        <div className="flex items-center justify-between">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white/[0.04] text-copper">
            <Users className="h-[18px] w-[18px]" />
          </span>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-fog">
            Creators and communities
          </span>
        </div>
        <h3 className="mt-6 font-display text-[1.5rem] font-medium leading-[1.1] tracking-[-0.03em] text-bone">
          Communities that run on good tools
        </h3>
        <p className="mt-3 text-[14px] leading-relaxed text-fog">
          Server owners, creator teams and communities who need bots, games, storefronts or a place to host them.
          We build tools that are free to run and honest about their limits.
        </p>
        <ul className="mt-6 space-y-2 border-t border-line pt-5 text-[13px] text-mist">
          <li>Bloom bot and custom Discord systems</li>
          <li>Games and Minecraft builds</li>
          <li>Storefronts, portals and hosting</li>
        </ul>
      </article>
    </div>
  );
}
