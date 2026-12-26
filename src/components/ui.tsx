import Link from "next/link";
import { ViewTransition } from "react";

/** Contenido de una página, al lado del menú. */
export function Page({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <ViewTransition enter="fade" exit="fade" default="none">
      <main
        className={`flex min-w-0 flex-1 flex-col gap-9 px-4 pb-14 pt-7 sm:px-8 lg:px-12 lg:pt-10 print:block print:p-0 ${className}`}
      >
        {children}
      </main>
    </ViewTransition>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="no-print flex flex-wrap items-end justify-between gap-5">
      <div className="min-w-0">
        <h1 className="text-balance text-3xl tracking-tight sm:text-[2.45rem]">{title}</h1>
        {subtitle ? <p className="mt-2 max-w-2xl text-lg text-soft">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </header>
  );
}

export function SectionHeading({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-5">
      <h2 className="text-2xl">{title}</h2>
      {description ? <p className="mt-1 max-w-2xl text-soft">{description}</p> : null}
    </div>
  );
}

type Variant = "primary" | "secondary" | "danger" | "text";

export function buttonClass(variant: Variant = "secondary", large = false) {
  return `btn btn-${variant}${large ? " btn-lg" : ""}`;
}

export function Button({
  variant = "primary",
  large,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  large?: boolean;
}) {
  return <button {...props} className={`${buttonClass(variant, large)} ${className}`} />;
}

export function ButtonLink({
  variant = "secondary",
  large,
  className = "",
  ...props
}: React.ComponentProps<typeof Link> & { variant?: Variant; large?: boolean }) {
  return <Link {...props} className={`${buttonClass(variant, large)} ${className}`} />;
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="row-link inline-flex min-h-[2.67rem] items-center gap-2 self-start pl-2 pr-3 font-medium"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5 flex-none fill-none stroke-current stroke-2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M15 5l-7 7 7 7" />
      </svg>
      {children}
    </Link>
  );
}

export function Mark() {
  return (
    <span className="flex items-center gap-3 font-semibold tracking-tight">
      <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 flex-none">
        <rect width="32" height="32" rx="7" fill="#15803D" />
        <path
          d="M11 22V10l10 12V10"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Libreta de notas
    </span>
  );
}

/** Panel gris claro para agrupar un formulario o un resumen. */
export function Panel({
  children,
  className = "",
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <section {...props} className={`rounded-xl bg-wash p-5 sm:p-6 ${className}`}>
      {children}
    </section>
  );
}

/** Promedio menor a 7: color y triángulo, para no depender solo del color. */
export function Low({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold text-low">
      <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 flex-none">
        <path d="M1 2h10L6 11z" fill="currentColor" />
      </svg>
      {children}
    </span>
  );
}

export function Progress({ value, active = true }: { value: number; active?: boolean }) {
  return (
    <span aria-hidden="true" className="block h-1.5 rounded-full bg-fill-strong">
      <span
        className={`block h-1.5 rounded-full ${active ? "bg-accent" : "bg-(--dot)"}`}
        style={{ width: `${value * 100}%` }}
      />
    </span>
  );
}

/** Pestañas que cambian la dirección de la página. */
export function SegLinks({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="seg">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          scroll={false}
          aria-current={item.active ? "page" : undefined}
        >
          {item.label}
        </Link>
      ))}
    </nav>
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
    <section className="max-w-xl">
      <h2 className="text-2xl">{title}</h2>
      {description ? <p className="mt-2 text-soft">{description}</p> : null}
      {children ? <div className="mt-6 flex flex-wrap gap-3">{children}</div> : null}
    </section>
  );
}

export function FormError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="font-medium text-low">
      {children}
    </p>
  );
}

export function FormSaved({ children }: { children?: React.ReactNode }) {
  return (
    <p role="status" className="font-medium text-accent empty:hidden">
      {children}
    </p>
  );
}

function Labeled({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-medium">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-sm text-soft">{hint}</span> : null}
    </label>
  );
}

export function Field({
  label,
  hint,
  ...props
}: React.ComponentProps<"input"> & { label: string; hint?: string }) {
  return (
    <Labeled label={label} hint={hint}>
      <input {...props} className="field" />
    </Labeled>
  );
}

export function TextAreaField({
  label,
  hint,
  ...props
}: React.ComponentProps<"textarea"> & { label: string; hint?: string }) {
  return (
    <Labeled label={label} hint={hint}>
      <textarea {...props} className="field resize-y" />
    </Labeled>
  );
}

export function SelectField({
  label,
  hint,
  children,
  ...props
}: React.ComponentProps<"select"> & { label: string; hint?: string }) {
  return (
    <Labeled label={label} hint={hint}>
      <select {...props} className="field">
        {children}
      </select>
    </Labeled>
  );
}
