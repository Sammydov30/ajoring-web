// Shared UI primitives so every screen reads as one system and no markup is
// repeated. Presentational only — no data or state here. All colours go through
// the semantic theme tokens (bg/surface/border/fg/muted + brand), so every
// component works in light and dark automatically.

import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

// --- Button ---

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-600 text-white shadow-sm shadow-brand-600/20 hover:bg-brand-700 hover:shadow-md hover:shadow-brand-600/25",
  secondary: "border border-border bg-surface text-fg hover:bg-surface-2",
  ghost: "text-brand-600 hover:bg-brand-500/10 dark:text-brand-300",
  danger: "border border-red-500/30 bg-red-500/5 text-red-600 hover:bg-red-500/10 dark:text-red-300",
};

export function Button({
  variant = "primary",
  loading = false,
  className,
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  return (
    <button
      className={cx(BUTTON_BASE, BUTTON_VARIANTS[variant], className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

// --- Form field (label + control + error), shared by inputs/selects/textareas ---

export function Field({
  label,
  error,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-fg">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

const CONTROL =
  "w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-fg placeholder:text-muted/70 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15";

export function Input({
  className,
  invalid,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input className={cx(CONTROL, invalid && "border-red-400", className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={cx(CONTROL, "appearance-none pr-10", className)} {...rest}>
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
    </div>
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(CONTROL, "min-h-24 resize-y", className)} {...rest} />;
}

// --- Surfaces ---

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cx(
        "theme-transition rounded-2xl border border-border bg-surface shadow-sm shadow-slate-900/[0.03] dark:shadow-black/20",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A tinted rounded chip holding a Lucide icon — used for stat tiles, nav, etc. */
export function IconChip({
  icon: Icon,
  className,
  tone = "brand",
}: {
  icon: LucideIcon;
  className?: string;
  tone?: "brand" | "amber" | "emerald" | "red" | "slate";
}) {
  const tones: Record<string, string> = {
    brand: "bg-brand-500/12 text-brand-600 dark:text-brand-300",
    amber: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
    emerald: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
    red: "bg-red-500/12 text-red-600 dark:text-red-300",
    slate: "bg-surface-2 text-muted",
  };
  return (
    <span className={cx("inline-flex items-center justify-center rounded-xl", tones[tone], className)}>
      <Icon className="h-5 w-5" aria-hidden="true" />
    </span>
  );
}

/** Labelled statistic with an icon — the dashboard's building block. */
export function StatTile({
  icon,
  label,
  children,
  tone = "brand",
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
  tone?: "brand" | "amber" | "emerald" | "red" | "slate";
}) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <IconChip icon={icon} tone={tone} className="h-11 w-11" />
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
        <div className="mt-1 text-lg font-bold text-fg">{children}</div>
      </div>
    </Card>
  );
}

// --- Feedback ---

type AlertTone = "error" | "success" | "info";

const ALERT_TONES: Record<AlertTone, string> = {
  error: "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-200",
  success: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200",
  info: "border-brand-500/25 bg-brand-500/10 text-brand-800 dark:text-brand-100",
};

export function Alert({ tone = "info", children }: { tone?: AlertTone; children: ReactNode }) {
  return (
    <div className={cx("rounded-xl border px-4 py-3 text-sm", ALERT_TONES[tone])} role="alert">
      {children}
    </div>
  );
}

const BADGE_TONES: Record<string, string> = {
  // KYC / account
  PENDING: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  APPROVED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  REJECTED: "bg-red-500/15 text-red-700 dark:text-red-300",
  ACTIVE: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  FROZEN: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  CLOSED: "bg-surface-2 text-muted",
  // loans
  APPLIED: "bg-brand-500/15 text-brand-700 dark:text-brand-300",
  DISBURSED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  CANCELLED: "bg-surface-2 text-muted",
  // installments
  PARTIAL: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  PAID: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  DEFAULT: "bg-surface-2 text-muted",
};

export function Badge({ value }: { value: string }) {
  const tone = BADGE_TONES[value] ?? BADGE_TONES.DEFAULT;
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide",
        tone,
      )}
    >
      {value}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cx("animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

/** Full-screen centered spinner, for route-level loading states. */
export function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg">
      <Spinner className="h-8 w-8 text-brand-500" />
    </div>
  );
}
