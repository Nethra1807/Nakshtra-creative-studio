// The constellation glyph is the site's one signature element (per the
// design brief: spend boldness in one place). Five connected nodes,
// deliberately irregular rather than a tidy geometric star — reads as
// "scattered points brought into a shape," the studio's own metaphor for
// what it does to a client's brand. Uses currentColor so it can sit on
// both the paper background (nav) and the ink background (footer) without
// a separate dark-mode variant.
export function ConstellationMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6 24 L14 9 L24 13 L20 26 L14 9 M14 9 L26 6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.55"
      />
      <circle cx="6" cy="24" r="1.8" fill="currentColor" />
      <circle cx="14" cy="9" r="2.2" fill="currentColor" />
      <circle cx="24" cy="13" r="1.6" fill="currentColor" />
      <circle cx="20" cy="26" r="1.6" fill="currentColor" />
      <circle cx="26" cy="6" r="1.3" fill="currentColor" />
    </svg>
  );
}

export function Logo({
  className = "",
  markClassName = "text-gold",
}: {
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <ConstellationMark className={`h-7 w-7 ${markClassName}`} />
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-medium">Nakshatra</span>
        <span className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-warm-gray">
          Creative Studio
        </span>
      </span>
    </span>
  );
}
