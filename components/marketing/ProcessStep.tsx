type ProcessStepProps = {
  number: string;
  title: string;
  description: string;
};

// The numeral is aria-hidden: the real sequence information comes from
// list order (this renders inside an <ol>, not <ul> — see Process.tsx)
// and from reading title + description in order. The big quiet numeral is
// a scanning aid for sighted users, not new information, so it doesn't
// need to clear text-contrast requirements the way title/description do —
// checked this deliberately rather than assuming a light decorative tone
// was fine by default.
export function ProcessStep({ number, title, description }: ProcessStepProps) {
  return (
    <li className="border-t border-ink/10 pt-6">
      <p aria-hidden="true" className="font-display text-3xl text-gold/70">
        {number}
      </p>
      <h3 className="mt-3 font-display text-xl font-medium text-ink">
        {title}
      </h3>
      <p className="mt-3 text-base leading-relaxed text-ink/70">
        {description}
      </p>
    </li>
  );
}
