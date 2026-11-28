import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

type FieldProps = {
  label: string;
  htmlFor: string;
  error?: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
};

export function FormField({
  label,
  htmlFor,
  error,
  required,
  hint,
  children,
}: FieldProps) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-bold" htmlFor={htmlFor}>
        {label}
        {required ? <span aria-label="wajib"> *</span> : null}
      </label>
      {children}
      {hint ? <p className="text-xs text-gray-dark">{hint}</p> : null}
      {error ? (
        <p className="text-sm font-bold text-red-text" id={`${htmlFor}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

const control =
  "min-h-11 w-full rounded-[var(--radius-sm)] border-2 border-ink bg-surface px-3 py-2 text-sm text-ink";

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${control} ${className}`} {...props} />;
}

export function Textarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${control} min-h-28 ${className}`} {...props} />;
}

export function Select({
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${control} ${className}`} {...props} />;
}

export function Checkbox(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="checkbox"
      className="size-5 border-2 border-ink accent-blue"
      {...props}
    />
  );
}
