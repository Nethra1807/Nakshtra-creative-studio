import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { ConstellationMark } from "./Logo";
import { Eyebrow } from "./SectionIntro";

// Server Component — no "use client". The only motion here is a CSS
// keyframe (see tailwind.config.ts's "fade-up" animation), so there is
// zero client-side JavaScript in this section at all, not just "kept to a
// minimum." prefers-reduced-motion is already handled globally in
// globals.css, so no reduced-motion logic needs to live here either.
export function Hero() {
  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden"
    >
      {/* Symbolic, not decorative: the exact same glyph as the logo,
          scaled up and faded to near-invisibility. It's a watermark, not
          an illustration — meant to be felt more than seen. Hidden below
          `sm` on purpose: on a narrow viewport there isn't enough negative
          space for it to stay quiet, so it would compete with the text
          instead of sitting behind it. */}
      <ConstellationMark className="pointer-events-none absolute -right-40 -top-16 hidden h-[30rem] w-[30rem] text-gold/[0.14] sm:block lg:-right-20 lg:h-[38rem] lg:w-[38rem]" />

      <Container className="relative z-10 py-20 sm:py-28 lg:py-36">
        <div className="max-w-2xl">
          <Eyebrow withDot className="animate-fade-up [animation-delay:0ms]">
            Brand Identity &amp; Digital Design
          </Eyebrow>

          <h1
            id="hero-heading"
            className="mt-6 animate-fade-up font-display text-4xl font-medium leading-[1.15] tracking-tight text-ink [animation-delay:100ms] sm:text-5xl lg:text-6xl"
          >
            Every idea starts as scattered points —{" "}
            <span className="text-teal">
              shaped into a brand worth remembering.
            </span>
          </h1>

          <p className="mt-6 max-w-xl animate-fade-up text-lg leading-relaxed text-ink/70 [animation-delay:200ms]">
            Nakshatra is an independent design studio for founders who want
            their brand to feel considered, not assembled. Every project is
            shaped personally — from the first sketch to the final file.
          </p>

          <div className="mt-10 flex animate-fade-up flex-wrap items-center gap-4 [animation-delay:300ms]">
            <Button href="#contact">Start Your Project</Button>
            <Button href="#portfolio" variant="secondary">
              View the Work
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
