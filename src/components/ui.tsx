// Shared UI primitives so every screen reads as one system and no markup is
// repeated. Presentational only - no data or state here. All colours go through
// the semantic theme tokens (bg/surface/border/fg/muted + brand), so every
// component works in light and dark automatically.

import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import {
  ChevronDown,
  Info,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  type LucideIcon,
} from "lucide-react";

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

// --- Button ---

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON_BASE =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2";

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

/** A tinted rounded chip holding a Lucide icon - used for stat tiles, nav, etc. */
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

/** Labelled statistic with an icon - the dashboard's building block. */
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

// Status palette - one source of truth. Every tone maps to the theme tokens
// defined in globals.css (success/warning/danger/info), so Alert and Badge
// share the exact same colours and `info` is always blue, never the teal brand.
type StatusTone = "info" | "success" | "warning" | "danger" | "neutral";

const TONE_TEXT: Record<StatusTone, string> = {
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  neutral: "text-muted",
};

// --- Alert: a notification. Carries an icon so it reads as an alert, distinct
// from inline body text; each tone has its own hue and glyph. ---

type AlertTone = "error" | "success" | "info" | "warning";

const ALERT_META: Record<AlertTone, { tone: StatusTone; border: string; bg: string; Icon: LucideIcon }> = {
  info: { tone: "info", border: "border-info/30", bg: "bg-info/10", Icon: Info },
  success: { tone: "success", border: "border-success/30", bg: "bg-success/10", Icon: CheckCircle2 },
  warning: { tone: "warning", border: "border-warning/30", bg: "bg-warning/10", Icon: AlertTriangle },
  error: { tone: "danger", border: "border-danger/30", bg: "bg-danger/10", Icon: AlertCircle },
};

export function Alert({ tone = "info", children }: { tone?: AlertTone; children: ReactNode }) {
  const { tone: status, border, bg, Icon } = ALERT_META[tone];
  return (
    <div className={cx("flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm", border, bg, TONE_TEXT[status])} role="alert">
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

// --- Badge: a compact status pill. Uses the same status palette. ---

const BADGE_TONE: Record<string, StatusTone> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  ACTIVE: "success",
  FROZEN: "warning",
  CLOSED: "neutral",
  APPLIED: "info",
  DISBURSED: "success",
  CANCELLED: "neutral",
  PARTIAL: "warning",
  PAID: "success",
  SUCCESS: "success",
  FAILED: "danger",
};

const BADGE_CLASS: Record<StatusTone, string> = {
  info: "bg-info/15 text-info",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  danger: "bg-danger/15 text-danger",
  neutral: "bg-surface-2 text-muted",
};

export function Badge({ value }: { value: string }) {
  const cls = BADGE_CLASS[BADGE_TONE[value] ?? "neutral"];
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide",
        cls,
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
