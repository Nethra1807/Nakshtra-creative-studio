import { Container } from "@/components/ui/Container";
import { Logo } from "./Logo";
import { NAV_LINKS } from "./navLinks";

// Footer nav = the same links as Navbar, plus Contact. Navbar can omit a
// plain "Contact" link because it has a persistent CTA button instead;
// Footer has no such button (kept minimal, per the brief), so without
// this a user who scrolls all the way down would have no way to reach
// Contact except scrolling back up — a real gap, not a style choice.
const FOOTER_LINKS = [...NAV_LINKS, { href: "#contact", label: "Contact" }];

// Server Component — no client JS. The one deliberate rhythm break on
// the page: every other section is on `paper`, this closes on `ink` — a
// firm, confident full stop rather than another identical section. Logo
// was built with this moment in mind (see its own comment about
// currentColor working on both backgrounds without a separate variant).
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink py-16 text-paper lg:py-20">
      <Container>
        <div className="flex flex-col items-center gap-8 sm:flex-row sm:justify-between">
          <a href="#top" aria-label="Nakshatra Creative Studio — home">
            <Logo className="text-paper" />
          </a>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center justify-center gap-6 sm:justify-end"
          >
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-paper/70 transition-colors hover:text-paper"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-12 border-t border-paper/10 pt-8 text-center">
          <p className="text-sm text-paper/60">
            &copy; {year} Nakshatra Creative Studio. All rights reserved.
          </p>
        </div>
      </Container>
    </footer>
  );
}
