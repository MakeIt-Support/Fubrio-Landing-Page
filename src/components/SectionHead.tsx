import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

export function SectionHead({
  index,
  label,
  title,
  description,
  action,
}: {
  index: string;
  label: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Reveal>
      <div className="flex flex-col gap-7 border-t border-line pt-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex items-center gap-3">
            <span className="section-index">{index}</span>
            <span className="h-px w-8 bg-copper/60" aria-hidden="true" />
            <span className="eyebrow">{label}</span>
          </div>
          <h2 className="display-title mt-5 text-[2.35rem] sm:text-[3.1rem] lg:text-[3.55rem]">{title}</h2>
          {description && (
            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-fog sm:text-base">{description}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </Reveal>
  );
}
