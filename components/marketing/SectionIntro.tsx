import type { ReactNode } from "react";
import { GoldDot } from "@/components/ui/GoldDot";

// The small mono uppercase label above every section heading — was
// byte-identical inline markup repeated in Hero, WhyNakshatra, Services,
// Portfolio, Process, Testimonials, and Contact (7 occurrences of the
// exact same className string). withDot matches Hero's version, which
// precedes its label with a GoldDot; other sections don't use the dot,
// so it stays optional rather than forcing a look every section didn't
// actually have.
export function Eyebrow({
  children,
  withDot = false,
  className = "",
}: {
  children: ReactNode;
  withDot?: boolean;
  className?: string;
}) {
  return (
    <p
      className={`font-mono text-xs uppercase tracking-[0.25em] text-ink/60 ${
        withDot ? "flex items-center gap-2" : ""
      } ${className}`}
    >
      {withDot && <GoldDot className="h-1.5 w-1.5" />}
      {children}
    </p>
  );
}

// The h2 section heading — was identical inline markup (id, className, and
// all) repeated in WhyNakshatra, Services, Portfolio, Process,
// Testimonials, and Contact. Hero's h1 is deliberately not this component
// — a page's single h1 has a different size scale and shouldn't be
// interchangeable with h2s by accident.
export function SectionHeading({
  id,
  children,
  className = "",
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <h2
      id={id}
      className={`mt-4 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl ${className}`}
    >
      {children}
    </h2>
  );
}
