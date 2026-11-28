import type { ReactNode } from "react";
import { AlertTriangle, Inbox, LoaderCircle } from "lucide-react";

export function Alert({
  tone = "info",
  children,
}: {
  tone?: "info" | "danger";
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex items-start gap-2 border-2 p-3 text-sm ${
        tone === "danger"
          ? "border-red-text bg-[var(--alert-danger)] text-red-text"
          : "border-blue bg-[var(--alert-info)] text-ink"
      }`}
    >
      {tone === "danger" ? (
        <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      ) : null}
      <div>{children}</div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="border-2 border-dashed border-gray p-8 text-center">
      <Inbox className="mx-auto size-8 text-gray-dark" aria-hidden="true" />
      <h2 className="mt-3 font-display text-lg font-black">{title}</h2>
      <p className="mt-1 text-sm text-gray-dark">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-label="Memuat"
      className={`animate-pulse border-2 border-[var(--skeleton-border)] bg-[var(--skeleton-bg)] ${className}`}
    >
      <LoaderCircle className="sr-only" aria-hidden="true" />
    </div>
  );
}
