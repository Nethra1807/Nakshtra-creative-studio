import { Container } from "@/components/ui/Container";
import { PortfolioCard } from "./PortfolioCard";
import { Eyebrow, SectionHeading } from "./SectionIntro";

// The five honest categories this section can show — matches the
// projectType dimension noted as a required addition to PortfolioProject
// in ARCHITECTURE.md Addendum 3 (separate from `category`, which
// describes the design discipline via ServiceCategory; this describes the
// kind of engagement instead).
type PortfolioItemType =
  | "Personal Project"
  | "Concept Project"
  | "Branding Exploration"
  | "UI/UX Case Study"
  | "Client Work";

type PortfolioItem = {
  title: string;
  type: PortfolioItemType;
  description: string;
  detail: string;
  featured?: boolean;
};

// Genuinely empty — no fictional projects, no invented case studies. This
// array is the actual content source; when real work exists, entries go
// here (and later, once Phase 4 ships, this becomes
// prisma.portfolioProject.findMany({ where: { isPublished: true } })
// instead — same shape, different source, no component rewrite).
const PORTFOLIO_ITEMS: PortfolioItem[] = [];

// Server Component — no client JS. Grid and empty state are both fully
// data-driven: this renders correctly for 0, 1, or 50 items with no
// layout changes required, and no assumption about which positions are
// featured.
export function Portfolio() {
  return (
    <section
      id="portfolio"
      aria-labelledby="portfolio-heading"
      className="py-24 lg:py-32"
    >
      <Container>
        <div className="max-w-xl">
          <Eyebrow>Selected Work</Eyebrow>
          <SectionHeading id="portfolio-heading">
            A few of the ideas shaped so far.
          </SectionHeading>
          <p className="mt-6 text-lg leading-relaxed text-ink/70">
            Personal projects, concept work, and client projects — shown here as
            each one is finished.
          </p>
        </div>

        {PORTFOLIO_ITEMS.length > 0 ? (
          <ul className="mt-16 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {PORTFOLIO_ITEMS.map((item) => (
              <PortfolioCard key={item.title} {...item} />
            ))}
          </ul>
        ) : (
          <p className="mt-16 text-base text-ink/60">
            New work is added here as it&rsquo;s finished — this section will
            grow over time.
          </p>
        )}
      </Container>
    </section>
  );
}
