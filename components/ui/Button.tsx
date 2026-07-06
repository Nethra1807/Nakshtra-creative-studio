import type { AnchorHTMLAttributes } from "react";
import { buttonClasses, type ButtonVariant } from "./buttonStyles";

type ButtonProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: ButtonVariant;
};

// An <a>, not a <button> — every current use is a navigational CTA
// (scroll to a section, or later, a mailto/tel link). SubmitButton is the
// separate component for real form submission — see its own comment.
export function Button({
  variant = "primary",
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <a className={`${buttonClasses(variant)} ${className}`} {...props}>
      {children}
    </a>
  );
}
