// The small gold dot preceding eyebrow labels and outcome lines — was
// duplicated as identical inline markup in Hero, WhyNakshatra,
// ServiceCard, and PortfolioCard. Always decorative (aria-hidden); the
// real content is the text next to it.
export function GoldDot({ className = "h-1 w-1" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block rounded-full bg-gold ${className}`}
    />
  );
}
