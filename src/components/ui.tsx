import Link from "next/link";
import { ViewTransition } from "react";

/** Clases de transición por tipo de navegación, iguales en entrada y salida. */
const navDirections = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "none",
} as const;

/** Envuelve el contenido de una página para animar la navegación. */
export function Page({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={navDirections} exit={navDirections} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

export function PageHeader({
  title,
  subtitle,
  backHref,
  backLabel = "Volver",
  actions,
  meta,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <header className="animate-rise mb-8">
      {backHref ? (
        <Link
          href={backHref}
          transitionTypes={["nav-back"]}
          className="text-muted hover:text-accent mb-3 inline-flex items-center gap-1.5 text-sm font-semibold transition-colors"
        >
          <span aria-hidden="true">←</span>
          {backLabel}
        </Link>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            {title}
          </h1>
          {subtitle ? (
            <p className="text-muted mt-2 max-w-2xl text-base leading-relaxed">
              {subtitle}
            </p>
          ) : null}
          {meta ? <div className="mt-3 flex flex-wrap gap-2">{meta}</div> : null}
        </div>
        {actions ? (
          <div className="no-print flex shrink-0 flex-wrap gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}

export function SectionHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {description ? (
          <p className="text-muted mt-1 text-sm">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="no-print flex flex-wrap gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "sm";

const variantClass: Record<Variant, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  ghost: "btn-ghost",
  danger: "btn-danger",
};

const sizeClass: Record<Size, string> = {
  md: "min-h-11 rounded-xl px-4 text-[0.95rem]",
  sm: "min-h-9 rounded-lg px-3 text-sm",
};

export function buttonClass(variant: Variant = "secondary", size: Size = "md") {
  return `btn ${variantClass[variant]} ${sizeClass[size]}`;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
}) {
  return (
    <button
      {...props}
      className={`${buttonClass(variant, size)} disabled:opacity-55 ${className}`}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "secondary",
  size = "md",
  direction = "forward",
  className = "",
  children,
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  direction?: "forward" | "back" | "none";
  className?: string;
  children: React.ReactNode;
}) {
  const transitionTypes =
    direction === "none" ? undefined : [`nav-${direction}`];
  return (
    <Link
      href={href}
      transitionTypes={transitionTypes}
      className={`${buttonClass(variant, size)} ${className}`}
    >
      {children}
    </Link>
  );
}

export function Card({
  children,
  className = "",
  as: Tag = "section",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
}) {
  return (
    <Tag className={`app-card rounded-2xl ${className}`}>{children}</Tag>
  );
}

export function CardLink({
  href,
  title,
  description,
  badge,
}: {
  href: string;
  title: string;
  description?: string;
  badge?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      transitionTypes={["nav-forward"]}
      className="app-card card-interactive group block rounded-2xl p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
        {badge ?? (
          <span
            aria-hidden="true"
            className="text-muted group-hover:text-accent transition-transform duration-200 group-hover:translate-x-0.5"
          >
            →
          </span>
        )}
      </div>
      {description ? (
        <p className="text-muted mt-1.5 text-sm">{description}</p>
      ) : null}
    </Link>
  );
}

export function Chip({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "accent" | "warning";
}) {
  const tones = {
    neutral: "chip",
    accent: "chip chip-accent",
    warning: "chip chip-warning",
  };
  return <span className={tones[tone]}>{children}</span>;
}

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="notice animate-rise mb-5 rounded-xl px-4 py-3 text-sm font-medium">
      {children}
    </p>
  );
}

export function EmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="animate-rise rounded-2xl border border-dashed p-10 text-center">
      <p className="text-base font-semibold">{title}</p>
      {description ? (
        <p className="text-muted mx-auto mt-2 max-w-md text-sm">{description}</p>
      ) : null}
      {children ? (
        <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>
      ) : null}
    </div>
  );
}

export function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
  defaultValue,
  hint,
  inputMode,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string;
  hint?: string;
  inputMode?: "text" | "numeric" | "decimal";
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue}
        inputMode={inputMode}
        className="form-control w-full rounded-xl px-3.5 py-2.5"
      />
      {hint ? <span className="text-muted mt-1.5 block text-xs">{hint}</span> : null}
    </label>
  );
}

export function TextAreaField({
  label,
  name,
  rows = 4,
  placeholder,
  defaultValue,
  hint,
}: {
  label: string;
  name: string;
  rows?: number;
  placeholder?: string;
  defaultValue?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <textarea
        name={name}
        rows={rows}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="form-control w-full resize-y rounded-xl px-3.5 py-2.5"
      />
      {hint ? <span className="text-muted mt-1.5 block text-xs">{hint}</span> : null}
    </label>
  );
}

export function SelectField({
  label,
  name,
  options,
  defaultValue,
  hint,
  required,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  hint?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <select
        name={name}
        defaultValue={defaultValue}
        required={required}
        className="form-control w-full rounded-xl px-3.5 py-2.5"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint ? <span className="text-muted mt-1.5 block text-xs">{hint}</span> : null}
    </label>
  );
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="app-card-muted rounded-xl border px-4 py-3">
      <p className="text-muted text-xs font-semibold uppercase tracking-wide">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="text-muted mt-0.5 text-xs">{hint}</p> : null}
    </div>
  );
}
