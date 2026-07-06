// Purely ornamental — no informational content, so aria-hidden is correct
// here (unlike Hero's ConstellationMark, which represents the brand and
// still stays decorative, this is a plain visual rule-break with no
// meaning a screen reader needs to convey). Reusable across any section
// that wants the same "hairline rule + small constellation cluster"
// transition — not a one-off.
export function SectionDivider() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center gap-4 text-gold/50"
    >
      <span className="h-px w-16 bg-current sm:w-24" />
      <svg viewBox="0 0 24 22" className="h-3.5 w-3.5" fill="none">
        <path
          d="M12 5L6 16M12 5L18 16"
          stroke="currentColor"
          strokeWidth="1"
          opacity="0.6"
        />
        <circle cx="12" cy="5" r="1.4" fill="currentColor" />
        <circle cx="6" cy="16" r="1.1" fill="currentColor" />
        <circle cx="18" cy="16" r="1.1" fill="currentColor" />
      </svg>
      <span className="h-px w-16 bg-current sm:w-24" />
    </div>
  );
}
