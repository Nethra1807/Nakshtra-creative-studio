type TestimonialCardProps = {
  quote: string;
  name: string;
  role: string;
};

// <figure>/<blockquote>/<figcaption> — the semantically correct HTML for
// an attributed quote, not a generic <div> with styled text.
export function TestimonialCard({ quote, name, role }: TestimonialCardProps) {
  return (
    <li className="border-t border-ink/10 pt-6">
      <figure>
        <blockquote className="font-display text-xl leading-snug text-ink">
          <p>&ldquo;{quote}&rdquo;</p>
        </blockquote>
        <figcaption className="mt-4 text-sm text-ink/60">
          <span className="font-medium text-ink/80">{name}</span> — {role}
        </figcaption>
      </figure>
    </li>
  );
}
