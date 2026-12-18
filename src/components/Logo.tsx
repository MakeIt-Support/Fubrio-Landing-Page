export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none">
      <path d="M4.5 6.5L15.5 12.8V15.6L9.6 19L15.5 22.3V25.5L4.5 19.4V6.5Z" fill="currentColor" />
      <path d="M17 10.4L27.5 4.5V22L21.8 25.4V15.2L17 17.9V10.4Z" fill="currentColor" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 text-bone">
      <LogoMark className="h-7 w-7" />
      <span className="font-display text-[1.2rem] font-bold uppercase leading-none tracking-[0.2em] text-bone">
        Fubrio
      </span>
    </span>
  );
}
