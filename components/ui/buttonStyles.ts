export type ButtonVariant = "primary" | "secondary";

// Shared between Button (an <a>, for navigation) and SubmitButton (a real
// <button>, for form submission) — see each component's own comments for
// why they're separate components rather than one stretched to cover
// both jobs. The visual language is identical, so it lives here once.
export function buttonClasses(variant: ButtonVariant = "primary") {
  const base =
    "inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-medium tracking-wide transition-colors duration-200";

  const variants: Record<ButtonVariant, string> = {
    primary: "bg-ink text-paper hover:bg-teal",
    secondary: "border border-ink/20 text-ink hover:border-ink/40",
  };

  return `${base} ${variants[variant]}`;
}
