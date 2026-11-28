import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "danger" | "secondary";
  icon?: ReactNode;
};

export function Button({
  variant = "primary",
  icon,
  className = "",
  children,
  ...props
}: Props) {
  const variants = {
    primary:
      "border-ink bg-blue text-white shadow-[3px_3px_0_var(--ink)] hover:-translate-y-px",
    danger:
      "border-ink bg-red-text text-white shadow-[3px_3px_0_var(--ink)] hover:-translate-y-px",
    secondary:
      "border-ink bg-surface text-ink shadow-[3px_3px_0_var(--ink)] hover:-translate-y-px",
  };

  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 border-2 px-4 py-2 text-sm font-bold transition-transform disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
