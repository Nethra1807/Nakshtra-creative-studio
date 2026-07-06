import { Container } from "@/components/ui/Container";
import { ContactForm } from "./ContactForm";
import { Eyebrow, SectionHeading } from "./SectionIntro";

// Server Component wrapping a client-only form — only the interactive
// part (ContactForm) needs "use client", keeping the JS boundary as small
// as possible rather than marking the whole section client-side.
export function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="py-24 lg:py-32"
    >
      <Container>
        <div className="max-w-xl">
          <Eyebrow>Get In Touch</Eyebrow>
          <SectionHeading id="contact-heading">
            Start with a conversation.
          </SectionHeading>
          <p className="mt-6 text-lg leading-relaxed text-ink/70">
            A few sentences about the project is enough to start — the rest
            comes from talking it through.
          </p>
        </div>

        {/* mt-16, matching every other section's intro-to-content gap
            (Portfolio, Testimonials, Process) — this used a smaller gap
            here with no documented reason for the difference, corrected. */}
        <div className="mt-16 max-w-xl">
          <ContactForm />
        </div>
      </Container>
    </section>
  );
}
