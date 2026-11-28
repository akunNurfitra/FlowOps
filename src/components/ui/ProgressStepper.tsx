export type ProgressStep = {
  label: string;
  state: "done" | "current" | "pending";
};

export function ProgressStepper({ steps }: { steps: ProgressStep[] }) {
  return (
    <ol
      className="grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(130px,1fr))]"
      aria-label="Progress workflow"
    >
      {steps.map((step, index) => (
        <li
          key={`${step.label}-${index}`}
          className={`border-2 p-3 text-xs font-bold ${
            step.state === "done"
              ? "border-green bg-[var(--progress-done)]"
              : step.state === "current"
                ? "border-blue bg-[var(--alert-info)]"
                : "border-gray bg-paper"
          }`}
          aria-current={step.state === "current" ? "step" : undefined}
        >
          {index + 1}. {step.label}
        </li>
      ))}
    </ol>
  );
}
