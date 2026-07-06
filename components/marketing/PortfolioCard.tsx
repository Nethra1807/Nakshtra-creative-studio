import { GoldDot } from "@/components/ui/GoldDot";

type PortfolioCardProps = {
  title: string;
  type: string;
  description: string;
  detail: string;
  featured?: boolean;
};

// Deliberately uniform size, regardless of `featured`. An earlier version
// gave featured items a wider grid span — that only avoids gaps for one
// specific count and ordering of items, and breaks the moment a 5th item
// is added or a different combination is marked featured. Featured status
// is signaled with a badge instead, which is safe for any number of items
// in any order — the actual instruction behind this choice.
export function PortfolioCard({
  title,
  type,
  description,
  detail,
  featured = false,
}: PortfolioCardProps) {
  return (
    <li className="group">
      <article>
        {/* Placeholder visual field for entries that don't have real
            images yet — a plain gradient, not a broken <img> or a
            hotlinked stock photo. This is a genuine fallback state (a
            real portfolio entry can exist before its photos are
            uploaded), not just a stand-in for fictional content. */}
        <div className="relative aspect-[4/3] w-full overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-ink/[0.04] to-gold/10 transition-colors duration-300 group-hover:to-gold/[0.16]"
          />
          {featured && (
            <span className="absolute left-4 top-4 flex items-center gap-2 bg-paper/90 px-2.5 py-1 font-mono text-[0.65rem] uppercase tracking-[0.15em] text-ink/70">
              <GoldDot />
              Featured
            </span>
          )}
        </div>
        <p className="mt-5 font-mono text-xs uppercase tracking-[0.2em] text-ink/60">
          {type}
        </p>
        {/* text-xl, matching every other card title on the site (ServiceCard,
            ProcessStep, WhyNakshatra's principles) — an earlier version scaled
            this up at the sm breakpoint, an unexplained drift from that
            convention with no documented reason, corrected here. */}
        <h3 className="mt-2 font-display text-xl font-medium text-ink">
          {title}
        </h3>
        <p className="mt-2 max-w-md text-base leading-relaxed text-ink/70">
          {description}
        </p>
        <p className="mt-3 text-sm text-ink/60">{detail}</p>
      </article>
    </li>
  );
}
