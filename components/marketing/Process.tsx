import { Container } from "@/components/ui/Container";
import { ProcessStep } from "./ProcessStep";
import { Eyebrow, SectionHeading } from "./SectionIntro";

const STEPS = [
  {
    number: "01",
    title: "Discovery",
    description:
      "Every project starts with a conversation about the actual problem — not a moodboard. What the business needs, who it's for, and what's already been tried.",
  },
  {
    number: "02",
    title: "Direction",
    description:
      "A handful of early directions, tested against the brief rather than personal taste. One gets chosen, refined, and pushed further before anything is finalized.",
  },
  {
    number: "03",
    title: "Design",
    description:
      "The chosen direction becomes a full system — identity, layouts, or interface, depending on the project — checked against how it will actually be used, not just how it looks on a screen.",
  },
  {
    number: "04",
    title: "Delivery",
    description:
      "Final files, organized and documented, handed over in a form that's actually usable — no loose ends, no guessing what a file is for.",
  },
];

// Server Component — no client JS. A plain hairline separates each step
// (same border-t pattern as Why Nakshatra's principles and Services'
// disciplines) — deliberately not reintroducing the constellation motif
// here, since it already did its narrative work in Hero and Why Nakshatra
// and shouldn't become decoration through repetition.
export function Process() {
  return (
    <section
      id="process"
      aria-labelledby="process-heading"
      className="py-24 lg:py-32"
    >
      <Container>
        <div className="max-w-xl">
          <Eyebrow>How It Works</Eyebrow>
          <SectionHeading id="process-heading">
            Four steps, every time.
          </SectionHeading>
          <p className="mt-6 text-lg leading-relaxed text-ink/70">
            The same process, whether the project is a full identity or a single
            interface — nothing skipped, nothing rushed to fit a deadline.
          </p>
        </div>

        {/* <ol>, not <ul> — this is a genuine sequence, unlike the
            principle/discipline lists elsewhere on the site. Uniform
            sizing throughout: no spanning items, so this scales to any
            number of steps without the gap risk found and fixed in
            Portfolio's featured-item layout. */}
        <ol className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {STEPS.map((step) => (
            <ProcessStep key={step.number} {...step} />
          ))}
        </ol>
      </Container>
    </section>
  );
}
