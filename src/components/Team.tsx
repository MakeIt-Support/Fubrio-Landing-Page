"use client";

import { useState } from "react";
import { ArrowUpRight, Instagram, Mail } from "lucide-react";
import type { TeamMember } from "@/lib/types";
import { Modal } from "./Modal";

function MemberCard({ member }: { member: TeamMember }) {
  return (
    <article className="group">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.5rem] border border-line bg-graphite">
        {member.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.photo}
            alt={member.name}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover grayscale contrast-[1.05] transition duration-700 group-hover:scale-[1.03] group-hover:grayscale-0"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center font-display text-6xl text-fog/30">
            {member.name.slice(0, 2)}
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/85 to-transparent" aria-hidden="true" />
        <div className="absolute left-5 top-5 flex items-center gap-2">
          <span className="rounded-full border border-white/15 bg-ink/60 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-mist backdrop-blur">
            {member.founder ? "Founder" : "Team"}
          </span>
        </div>
        <div className="absolute inset-x-5 bottom-5">
          <h3 className="font-display text-[1.7rem] font-medium leading-none tracking-[-0.035em] text-bone">
            {member.name}
          </h3>
          <p className="mt-1.5 text-[12.5px] text-mist">{member.role}</p>
        </div>
      </div>

      <p className="mt-4 text-[13.5px] leading-relaxed text-fog">{member.bio}</p>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {member.linkedin && (
          <a
            href={member.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-mist underline-offset-4 transition hover:text-copper hover:underline"
          >
            LinkedIn
            <ArrowUpRight className="h-3 w-3" />
          </a>
        )}
        {member.instagram && (
          <a
            href={member.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-mist underline-offset-4 transition hover:text-copper hover:underline"
          >
            <Instagram className="h-3 w-3" />
            Instagram
          </a>
        )}
        {member.email && (
          <a
            href={`mailto:${member.email}`}
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-mist underline-offset-4 transition hover:text-copper hover:underline"
          >
            <Mail className="h-3 w-3" />
            Email
          </a>
        )}
        {member.website && (
          <a
            href={member.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-mist underline-offset-4 transition hover:text-copper hover:underline"
          >
            Website
            <ArrowUpRight className="h-3 w-3" />
          </a>
        )}
      </div>
    </article>
  );
}

export function Team({ team }: { team: TeamMember[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-10">
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:max-w-3xl">
        {team.map((member) => (
          <MemberCard key={member.id} member={member} />
        ))}
      </div>

      {team.length > 0 && (
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-coal/50 px-6 py-5">
          <p className="max-w-xl text-[13px] leading-relaxed text-fog">
            No account managers and no handoff layer. The people who scope the work are the people who answer the
            email.
          </p>
          <button type="button" onClick={() => setOpen(true)} className="btn-primary shrink-0">
            View the full team ({team.length})
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        eyebrow="Founder and team"
        title="The people behind Fubrio"
        wide
      >
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((member) => (
            <MemberCard key={member.id} member={member} />
          ))}
        </div>
        <p className="mt-8 border-t border-line pt-5 text-[12.5px] text-fog">
          Fubrio is headquartered in India and works with clients and communities across time zones. The fastest
          way to reach the team is the Fubrio Discord.
        </p>
      </Modal>
    </div>
  );
}
