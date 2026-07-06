import { Container } from "@/components/ui/Container";
import { GoldDot } from "@/components/ui/GoldDot";
import { SectionDivider } from "./SectionDivider";
import { Eyebrow, SectionHeading } from "./SectionIntro";

const PRINCIPLES = [
  {
    label: "Process",
    title: "Every project begins with listening.",
    body: "Real questions about the business come first — not a moodboard. The brief shapes the visual language, never the other way around.",
  },
  {
    label: "Permanence",
    title: "Built to last, not to trend.",
    body: "Trends expire. A well-considered identity should still feel right in ten years, not just on the day it launches.",
  },
  {
    label: "Craft",
    title: "Every detail is considered.",
    body: "The kerning, the spacing, the weight of a line — nothing is left on a default setting. Care shows, even when no one is looking for it.",
  },
];

// Server Component — no client JS needed for a static, text-led section.
export function WhyNakshatra() {
  return (
    <section id="why" aria-labelledby="why-heading" className="py-24 lg:py-32">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow>Why Nakshatra</Eyebrow>
          <SectionHeading id="why-heading">
            A name that means &ldquo;a fixed point in the sky.&rdquo;
          </SectionHeading>
          <p className="mt-6 text-lg leading-relaxed text-ink/70">
            In Sanskrit, a nakshatra is a fixed star — the point navigators once
            used to find their way. I named the studio after that idea on
            purpose: a brand, done well, should work the same way — a fixed
            point people orient around, not a decoration applied at the end.
            That takes real listening, and more time than a template allows.
          </p>
        </div>

        <div className="my-16">
          <SectionDivider />
        </div>

        <ul className="grid gap-10 sm:grid-cols-3 sm:gap-8">
          {PRINCIPLES.map((principle) => (
            <li key={principle.label} className="border-t border-ink/10 pt-6">
              <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-ink/60">
                <GoldDot />
                {principle.label}
              </p>
              <h3 className="mt-3 font-display text-xl font-medium text-ink">
                {principle.title}
              </h3>
              <p className="mt-3 text-base leading-relaxed text-ink/70">
                {principle.body}
              </p>
            </li>
          ))}
        </ul>

        <p className="mx-auto mt-16 max-w-xl text-center text-base text-ink/60">
          It&rsquo;s the same philosophy behind every project.
        </p>
      </Container>
    </section>
  );
}
