import { Container } from "@/components/ui/Container";
import { TestimonialCard } from "./TestimonialCard";
import { Eyebrow, SectionHeading } from "./SectionIntro";

type Testimonial = {
  quote: string;
  name: string;
  role: string;
};

// Genuinely empty — the same honesty rule applied to Portfolio applies
// here, more so: a fabricated quote attributed to a named person is a
// well-known dishonest practice, not a lesser version of an invented case
// study. Real testimonials go here once real clients are happy to share
// them; nothing is written in the meantime to fill the space.
const TESTIMONIALS: Testimonial[] = [];

// Server Component — no client JS. Same conditional grid/empty-state
// pattern as Portfolio: fully data-driven, correct for 0 or any N entries
// with no layout changes required.
export function Testimonials() {
  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className="py-24 lg:py-32"
    >
      <Container>
        <div className="max-w-xl">
          <Eyebrow>What Clients Say</Eyebrow>
          <SectionHeading id="testimonials-heading">
            In their own words.
          </SectionHeading>
        </div>

        {TESTIMONIALS.length > 0 ? (
          <ul className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map((testimonial) => (
              <TestimonialCard key={testimonial.name} {...testimonial} />
            ))}
          </ul>
        ) : (
          <p className="mt-16 text-base text-ink/60">
            The first testimonials will appear here once a few projects are
            finished.
          </p>
        )}
      </Container>
    </section>
  );
}
