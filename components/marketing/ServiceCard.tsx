import { GoldDot } from "@/components/ui/GoldDot";

type ServiceCardProps = {
  title: string;
  description: string;
  outcome: string;
};

// Deliberately no icon prop. Six disciplines carried by typography and
// restraint reads more premium than an icon-per-card grid — and adding an
// unused prop now for a hypothetical future icon would be speculative,
// not reusable. If icons are ever wanted, extending this contract is
// trivial; guessing at it now isn't worth the complexity.
export function ServiceCard({ title, description, outcome }: ServiceCardProps) {
  return (
    <li className="group border-t border-ink/10 pt-6 transition-colors duration-300 hover:border-gold/60">
      <h3 className="font-display text-xl font-medium text-ink transition-transform duration-300 group-hover:-translate-y-0.5">
        {title}
      </h3>
      <p className="mt-3 text-base leading-relaxed text-ink/70">
        {description}
      </p>
      <p className="mt-4 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.15em] text-ink/60">
        <GoldDot />
        {outcome}
      </p>
    </li>
  );
}
