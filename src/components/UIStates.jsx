import { AlertCircle, CheckCircle2, Info, Inbox } from "lucide-react";

export function StatCardSkeleton() {
  return (
    <div className="gadaa-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="gadaa-skeleton h-4 w-24 rounded" />
        <div className="gadaa-skeleton h-9 w-9 rounded-lg" />
      </div>
      <div className="gadaa-skeleton h-8 w-16 rounded" />
      <div className="gadaa-skeleton h-3 w-36 rounded" />
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 px-5 py-4">
          {Array.from({ length: cols }).map((__, c) => (
            <div
              key={c}
              className={`gadaa-skeleton h-4 rounded ${
                c === 0 ? "w-1/4" : c === cols - 1 ? "w-16 ml-auto" : "w-1/6"
              }`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action = null }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-subtle text-ink-secondary">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-[13px] text-ink-secondary">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function AlertBanner({ variant = "error", children, className = "" }) {
  const styles = {
    error: "border-[#DC2626]/25 bg-[#DC2626]/8 text-[#B91C1C]",
    warning: "border-[#D97706]/25 bg-[#D97706]/8 text-[#B45309]",
    success: "border-[#16A34A]/25 bg-[#16A34A]/8 text-[#15803D]",
    info: "border-[#1769F5]/25 bg-[#1769F5]/8 text-[#12366B]",
  };
  const Icon =
    variant === "success"
      ? CheckCircle2
      : variant === "info"
        ? Info
        : AlertCircle;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13px] ${
        styles[variant] || styles.error
      } ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
