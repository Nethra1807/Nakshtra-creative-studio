import type { ButtonHTMLAttributes } from "react";
import { buttonClasses, type ButtonVariant } from "./buttonStyles";

type SubmitButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

// A real <button type="submit">, deliberately separate from Button
// (which renders an <a> for navigation). Forms need an actual button
// element to submit correctly and to support a real disabled state
// while a request is in flight — an anchor tag can't do either properly.
export function SubmitButton({
  variant = "primary",
  className = "",
  children,
  ...props
}: SubmitButtonProps) {
  return (
    <button
      type="submit"
      className={`${buttonClasses(variant)} disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
