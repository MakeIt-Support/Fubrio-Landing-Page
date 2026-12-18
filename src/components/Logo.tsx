export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="relative flex h-8 w-8 items-center justify-center rounded-[0.6rem] border border-white/15 bg-graphite">
        <svg viewBox="0 0 32 32" className="h-[22px] w-[22px]" aria-hidden="true">
          <path
            d="M8.5 9h13.4L11.6 23h10.4"
            fill="none"
            stroke="#EDEDE7"
            strokeWidth="2.6"
            strokeLinecap="square"
          />
          <circle cx="23.6" cy="9" r="2.1" fill="#D26A42" />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-[1.35rem] font-semibold leading-none tracking-[-0.04em] text-bone">
          Fubrio<span className="text-copper">.</span>
        </span>
      )}
    </span>
  );
}
