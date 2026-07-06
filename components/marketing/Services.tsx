import { Container } from "@/components/ui/Container";
import { ServiceCard } from "./ServiceCard";
import { Eyebrow, SectionHeading } from "./SectionIntro";

// TODO(data): this is static content matching the frozen architecture's
// intent that Service becomes a real database-backed catalog (see
// ARCHITECTURE.md Step 6, GET /api/services). Wiring that up is a
// separate, deliberate task — not done here, and "Packaging Design" below
// has no corresponding ServiceCategory enum value yet if/when it moves to
// the database.
const SERVICES = [
  {
    title: "Brand Identity",
    description:
      "The complete visual and verbal system a business runs on — mark, color, type, voice, and the rules that hold them together.",
    outcome: "The foundation everything else is built on.",
  },
  {
    title: "Logo Design",
    description:
      "A single mark, refined until it works everywhere it needs to — a favicon, a signage board, a business card.",
    outcome: "Legible at any size, memorable at first glance.",
  },
  {
    title: "UI/UX Design",
    description:
      "Interfaces designed around how people actually use them, not just how they look in a mockup.",
    outcome: "Considered enough that no one has to think about it.",
  },
  {
    title: "Website Design",
    description:
      "A site built to carry the brand through — not a template with a new logo dropped in.",
    outcome: "The brand, working in a browser.",
  },
  {
    title: "Social Media Design",
    description:
      "A visual system that holds together across a dozen formats and platforms, without losing its shape.",
    outcome: "One identity, consistent everywhere it shows up.",
  },
  {
    title: "Packaging Design",
    description:
      "The version of the brand a customer actually holds — where materials, print, and structure meet the identity.",
    outcome: "The first impression made by hand, not a screen.",
  },
];

// Server Component — no client JS. The hover interaction on each
// ServiceCard is pure CSS (:hover / group-hover), so there is nothing here
// that needs a "use client" boundary.
export function Services() {
  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="py-24 lg:py-32"
    >
      <Container>
        <div className="max-w-xl">
          <Eyebrow>What We Do</Eyebrow>
          <SectionHeading id="services-heading">
            Six disciplines. One point of view.
          </SectionHeading>
          <p className="mt-6 text-lg leading-relaxed text-ink/70">
            Every project starts differently — a new brand, a tired one, a
            single interface that needs to feel considered. Whatever the
            starting point, the work below shares the same standard.
          </p>
        </div>

        {/* The lg:-only nth-child offsets stagger the middle column of each
            row (items 2 and 5 in a 3-column grid) for quiet asymmetry —
            scoped to lg so it doesn't misalign at the 2-column tablet
            breakpoint, where "middle column" isn't a meaningful position. */}
        <ul className="mt-16 grid items-start gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:[&>*:nth-child(2)]:mt-10 lg:[&>*:nth-child(5)]:mt-10">
          {SERVICES.map((service) => (
            <ServiceCard key={service.title} {...service} />
          ))}
        </ul>
      </Container>
    </section>
  );
}
