import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({
  kicker,
  title,
  description,
  actions,
}: {
  kicker?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div className="max-w-3xl">
        {kicker && <p className="section-kicker">{kicker}</p>}
        <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">{title}</h1>
        {description && <p className="mt-4 max-w-2xl text-base leading-8 text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

type FieldProps = {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
};

export function Field({ label, name, type = "text", defaultValue, placeholder, required, disabled, hint }: FieldProps) {
  return (
    <div>
      <label htmlFor={name} className="label">
        {label} {required && <span className="text-accent">*</span>}
      </label>
      <input id={name} name={name} type={type} defaultValue={defaultValue} placeholder={placeholder} required={required} disabled={disabled} className="input" />
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export function TextareaField({ label, name, rows = 4, defaultValue, placeholder, required, hint }: FieldProps & { rows?: number }) {
  return (
    <div>
      <label htmlFor={name} className="label">
        {label} {required && <span className="text-accent">*</span>}
      </label>
      <textarea id={name} name={name} rows={rows} defaultValue={defaultValue} placeholder={placeholder} required={required} className="input resize-y" />
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export function FormMessage({ state }: { state: { ok: boolean; message: string } }) {
  if (!state.message) return null;
  return (
    <div
      className={`rounded-xl border px-4 py-3 text-sm ${
        state.ok
          ? "border-[rgba(16,185,129,0.3)] bg-[rgba(16,185,129,0.1)] text-[#6ee7b7]"
          : "border-[rgba(244,63,94,0.3)] bg-[rgba(244,63,94,0.1)] text-[#fda4af]"
      }`}
      role="status"
      aria-live="polite"
    >
      {state.message}
    </div>
  );
}

// Client forms use this shape locally so they do not need a server action.
export type ClientFormState = { ok: boolean; message: string };

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-accent">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6" /></svg>
      {label}
    </Link>
  );
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "Date TBA";
  const d = typeof value === "string" ? new Date(value) : value;
  if (isNaN(d.getTime())) return "Date TBA";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
