"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Logo } from "./Logo";
import { NAV_LINKS } from "./navLinks";

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Subtle depth cue once the page has scrolled past the very top — a
  // shadow/border shift, not a color or size change, so it stays quiet.
  // rAF-throttled and only ever sets a boolean, so this fires far less
  // often than "on every scroll pixel," and React itself skips the
  // re-render on any tick where the boolean doesn't actually flip.
  useEffect(() => {
    let ticking = false;
    function handleScroll() {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > 8);
          ticking = false;
        });
        ticking = true;
      }
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Escape closes the menu and returns focus to the toggle button — the
  // standard expectation for any disclosure-style menu, not a full modal
  // focus trap (which this isn't; it's a simple nav disclosure, and a full
  // trap would be over-engineering for what it is).
  useEffect(() => {
    if (!isMenuOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  function closeMenu() {
    setIsMenuOpen(false);
  }

  return (
    <header
      className={`sticky top-0 z-50 border-b bg-paper/85 backdrop-blur-md transition-[box-shadow,border-color] duration-200 ${
        isScrolled ? "border-ink/15 shadow-sm shadow-ink/5" : "border-ink/10"
      }`}
    >
      <Container className="flex h-20 items-center justify-between">
        <a href="#top" aria-label="Nakshatra Creative Studio — home">
          <Logo />
        </a>

        {/* Desktop nav */}
        <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm text-ink/70 transition-colors hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden lg:block">
          <Button href="#contact">Start a project</Button>
        </div>

        {/* Mobile menu toggle */}
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-nav"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          className="flex h-10 w-10 items-center justify-center lg:hidden"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            {isMenuOpen ? (
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </Container>

      {/* Mobile nav panel — always mounted (not conditionally rendered) so
          it can transition open/closed instead of popping, and so
          aria-controls="mobile-nav" above always refers to a real element.
          aria-hidden + tabIndex={-1} on every focusable child when closed
          prevent tabbing into links that are visually collapsed — without
          this, max-h-0 + overflow-hidden clips them visually but leaves
          them fully keyboard-focusable, which is a real accessibility bug. */}
      <nav
        id="mobile-nav"
        aria-label="Primary"
        aria-hidden={!isMenuOpen}
        className={`overflow-hidden border-t bg-paper transition-[max-height,opacity] duration-300 ease-out lg:hidden ${
          isMenuOpen
            ? "max-h-96 border-ink/10 opacity-100"
            : "max-h-0 border-transparent opacity-0"
        }`}
      >
        <Container className="flex flex-col gap-1 py-4">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              tabIndex={isMenuOpen ? 0 : -1}
              onClick={closeMenu}
              className="rounded-lg px-3 py-3 text-base text-ink/80 hover:bg-ink/5"
            >
              {link.label}
            </a>
          ))}
          <Button
            href="#contact"
            tabIndex={isMenuOpen ? 0 : -1}
            className="mt-2"
            onClick={closeMenu}
          >
            Start a project
          </Button>
        </Container>
      </nav>
    </header>
  );
}
