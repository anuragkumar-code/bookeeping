"use client";

import { clsx } from "clsx";
import { Loader2 } from "lucide-react";

// ─────────────────────────────────────────────
// BUTTON
// ─────────────────────────────────────────────

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  className,
  ...props
}) {
  const base = "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed select-none";

  const variants = {
    primary:   "bg-primary-600 text-white hover:bg-primary-700 focus:ring-primary-500 active:bg-primary-800",
    secondary: "bg-white text-neutral-700 border border-neutral-200 hover:bg-neutral-50 focus:ring-neutral-300",
    ghost:     "text-neutral-600 hover:bg-neutral-100 focus:ring-neutral-200",
    danger:    "bg-danger-600 text-white hover:bg-danger-700 focus:ring-danger-500",
    success:   "bg-success-600 text-white hover:bg-success-700 focus:ring-success-500",
  };

  const sizes = {
    sm: "text-xs px-3 py-1.5 h-8",
    md: "text-sm px-4 py-2 h-9",
    lg: "text-base px-5 py-2.5 h-11",
  };

  return (
    <button
      className={clsx(base, variants[variant], sizes[size], className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

// ─────────────────────────────────────────────
// INPUT
// ─────────────────────────────────────────────

export function Input({ label, error, hint, className, ...props }) {
  return (
    <div className="w-full">
      {label && <label className="block text-sm font-medium text-neutral-700 mb-1.5">{label}</label>}
      <input
        className={clsx(
          "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-neutral-900 placeholder-neutral-400",
          "focus:outline-none focus:ring-2 focus:border-transparent transition-colors duration-150",
          error
            ? "border-danger-500 focus:ring-danger-500"
            : "border-neutral-200 focus:ring-primary-500",
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-danger-600">{error}</p>}
      {!error && hint && <p className="mt-1 text-xs text-neutral-400">{hint}</p>}
    </div>
  );
}

export function Textarea({ label, error, hint, className, ...props }) {
  return (
    <div className="w-full">
      {label && <label className="block text-sm font-medium text-neutral-700 mb-1.5">{label}</label>}
      <textarea
        className={clsx(
          "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-neutral-900 placeholder-neutral-400",
          "focus:outline-none focus:ring-2 focus:border-transparent transition-colors duration-150 resize-none",
          error ? "border-danger-500 focus:ring-danger-500" : "border-neutral-200 focus:ring-primary-500",
          className
        )}
        rows={3}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-danger-600">{error}</p>}
    </div>
  );
}

export function Select({ label, error, hint, children, className, ...props }) {
  return (
    <div className="w-full">
      {label && <label className="block text-sm font-medium text-neutral-700 mb-1.5">{label}</label>}
      <select
        className={clsx(
          "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-neutral-900",
          "focus:outline-none focus:ring-2 focus:border-transparent transition-colors duration-150",
          error ? "border-danger-500 focus:ring-danger-500" : "border-neutral-200 focus:ring-primary-500",
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-danger-600">{error}</p>}
    </div>
  );
}

// ─────────────────────────────────────────────
// BADGE
// ─────────────────────────────────────────────

const badgeVariants = {
  green:  "bg-success-100 text-success-700",
  yellow: "bg-warning-100 text-warning-700",
  red:    "bg-danger-100 text-danger-700",
  blue:   "bg-info-100 text-info-600",
  gray:   "bg-neutral-100 text-neutral-600",
  purple: "bg-primary-100 text-primary-700",
};

export function Badge({ children, variant = "gray", className }) {
  return (
    <span className={clsx(
      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
      badgeVariants[variant],
      className
    )}>
      {children}
    </span>
  );
}

// ─────────────────────────────────────────────
// SKELETON
// ─────────────────────────────────────────────

export function Skeleton({ className, ...props }) {
  return (
    <div
      className={clsx("bg-neutral-200 rounded animate-skeleton-pulse", className)}
      {...props}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="card p-5 space-y-3">
      <div className="flex items-center gap-3">
        <Skeleton className="w-10 h-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-3/4" />
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 p-4">
      <Skeleton className="w-9 h-9 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="h-3 w-28" />
      </div>
      <Skeleton className="h-6 w-16 rounded-full" />
    </div>
  );
}

// ─────────────────────────────────────────────
// AVATAR
// ─────────────────────────────────────────────

export function Avatar({ name, src, size = "md", className }) {
  const sizes = { sm: "w-7 h-7 text-xs", md: "w-9 h-9 text-sm", lg: "w-11 h-11 text-base" };
  const initials = name
    ? name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()
    : "?";

  const colors = [
    "bg-primary-100 text-primary-700",
    "bg-success-100 text-success-700",
    "bg-warning-100 text-warning-700",
    "bg-info-100 text-info-700",
  ];
  const colorIdx = name ? name.charCodeAt(0) % colors.length : 0;

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={clsx("rounded-full object-cover", sizes[size], className)}
      />
    );
  }

  return (
    <div className={clsx(
      "rounded-full flex items-center justify-center font-semibold flex-shrink-0",
      sizes[size],
      colors[colorIdx],
      className
    )}>
      {initials}
    </div>
  );
}

// ─────────────────────────────────────────────
// CARD
// ─────────────────────────────────────────────

export function Card({ children, className, hover, onClick }) {
  return (
    <div
      className={clsx(
        "bg-white rounded-xl shadow-card border border-neutral-100",
        hover && "transition-shadow duration-200 hover:shadow-card-hover cursor-pointer",
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────
// EMPTY STATE
// ─────────────────────────────────────────────

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-neutral-100 flex items-center justify-center mb-4">
          <Icon className="w-7 h-7 text-neutral-400" />
        </div>
      )}
      <h3 className="text-base font-semibold text-neutral-800 mb-1">{title}</h3>
      {description && <p className="text-sm text-neutral-500 max-w-xs mb-5">{description}</p>}
      {action}
    </div>
  );
}

// ─────────────────────────────────────────────
// DIVIDER
// ─────────────────────────────────────────────

export function Divider({ className }) {
  return <hr className={clsx("border-neutral-100", className)} />;
}

// ─────────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────────

export function StatCard({ label, value, icon: Icon, trend, color = "primary" }) {
  const colors = {
    primary: "bg-primary-50 text-primary-600",
    success: "bg-success-50 text-success-600",
    warning: "bg-warning-50 text-warning-600",
    danger:  "bg-danger-50 text-danger-600",
    info:    "bg-info-50 text-info-600",
  };

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-neutral-500 mb-1">{label}</p>
          <p className="text-2xl font-bold text-neutral-900">{value}</p>
          {trend && <p className="text-xs text-neutral-400 mt-1">{trend}</p>}
        </div>
        {Icon && (
          <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center", colors[color])}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </Card>
  );
}
