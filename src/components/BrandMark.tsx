// Placeholder brand mark: a ring motif ("AjoRing") in the brand teal, plus the
// wordmark. When the real logo arrives, swap the <Logo> SVG here - nothing else
// in the app references the artwork directly.

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} role="img" aria-label="AjoRing logo">
      <defs>
        <linearGradient id="ajoring-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
      </defs>
      {/* Outer ring */}
      <circle cx="20" cy="20" r="15" fill="none" stroke="url(#ajoring-ring)" strokeWidth="4.5" />
      {/* Interlocking contribution arc - a cooperative "ring" of members */}
      <path
        d="M20 7 a13 13 0 0 1 11.3 6.5"
        fill="none"
        stroke="var(--surface, #fff)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20" r="5" fill="url(#ajoring-ring)" />
    </svg>
  );
}

export function BrandMark({
  collapsed = false,
  className = "",
}: {
  collapsed?: boolean;
  className?: string;
}) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <Logo className="h-8 w-8 shrink-0" />
      {!collapsed && (
        <span className="flex flex-col leading-none">
          <span className="text-lg font-extrabold tracking-tight text-fg">AjoRing</span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
            Cooperative
          </span>
        </span>
      )}
    </span>
  );
}
