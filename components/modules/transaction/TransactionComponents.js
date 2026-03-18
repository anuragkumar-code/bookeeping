"use client";

import { clsx } from "clsx";
import {
  CheckCircle2, HelpCircle, CheckSquare,
  TrendingUp, TrendingDown, Minus,
  Clock, MessageSquare, CheckCheck,
} from "lucide-react";

// ─────────────────────────────────────────────
// TRANSACTION STATUS BADGE
// ─────────────────────────────────────────────

const TX_STATUS = {
  CLEAR:    { label: "Clear",    icon: CheckCircle2, bg: "bg-success-50",  text: "text-success-700",  border: "border-success-200"  },
  UNCLEAR:  { label: "Unclear",  icon: HelpCircle,   bg: "bg-warning-50",  text: "text-warning-700",  border: "border-warning-200"  },
  RESOLVED: { label: "Resolved", icon: CheckSquare,  bg: "bg-primary-50",  text: "text-primary-700",  border: "border-primary-200"  },
};

export function TransactionStatusBadge({ status }) {
  const cfg = TX_STATUS[status] || TX_STATUS.CLEAR;
  const Icon = cfg.icon;
  return (
    <span className={clsx(
      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border",
      cfg.bg, cfg.text, cfg.border
    )}>
      <Icon className="w-3.5 h-3.5" />
      {cfg.label}
    </span>
  );
}

// ─────────────────────────────────────────────
// QUERY STATUS BADGE
// ─────────────────────────────────────────────

const QUERY_STATUS = {
  PENDING:  { label: "Pending",  icon: Clock,         bg: "bg-warning-50",  text: "text-warning-700"  },
  ANSWERED: { label: "Answered", icon: MessageSquare, bg: "bg-info-50",     text: "text-info-700"     },
  CLOSED:   { label: "Closed",   icon: CheckCheck,    bg: "bg-neutral-100", text: "text-neutral-600"  },
};

export function QueryStatusBadge({ status }) {
  const cfg = QUERY_STATUS[status] || QUERY_STATUS.PENDING;
  const Icon = cfg.icon;
  return (
    <span className={clsx(
      "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium",
      cfg.bg, cfg.text
    )}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

// ─────────────────────────────────────────────
// AMOUNT DISPLAY
// ─────────────────────────────────────────────

export function Amount({ value, className }) {
  const num = parseFloat(value);
  const abs = Math.abs(num).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const isNeg = num < 0;
  const isZero = num === 0;

  return (
    <span className={clsx(
      "inline-flex items-center gap-1 font-semibold tabular-nums",
      isNeg  ? "text-danger-600"  : "",
      !isNeg && !isZero ? "text-success-700" : "",
      isZero ? "text-neutral-500" : "",
      className
    )}>
      {isNeg ? <TrendingDown className="w-3.5 h-3.5" /> : isZero ? <Minus className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
      ${abs}
    </span>
  );
}

// ─────────────────────────────────────────────
// TRANSACTION CARD (staff view)
// ─────────────────────────────────────────────

export function TransactionCard({ transaction, onClick, onFlag }) {
  const hasOpenQueries = transaction.queries?.some((q) => q.status === "PENDING");
  const hasQueries     = (transaction._count?.queries || 0) > 0;

  return (
    <div
      className={clsx(
        "group bg-white rounded-xl border transition-all duration-200 cursor-pointer",
        transaction.status === "UNCLEAR"
          ? "border-warning-300 shadow-[0_0_0_1px_rgba(245,158,11,0.15)] hover:shadow-[0_4px_16px_rgba(245,158,11,0.15)]"
          : "border-neutral-100 shadow-card hover:shadow-card-hover",
      )}
      onClick={onClick}
    >
      <div className="p-4">
        {/* Top row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-neutral-900 truncate">{transaction.description}</p>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <span className="text-xs text-neutral-400">
                {new Date(transaction.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </span>
              {transaction.reference && (
                <>
                  <span className="text-neutral-200">·</span>
                  <span className="text-xs text-neutral-400 font-mono">{transaction.reference}</span>
                </>
              )}
              {transaction.category && (
                <>
                  <span className="text-neutral-200">·</span>
                  <span className="text-xs bg-neutral-100 text-neutral-600 px-1.5 py-0.5 rounded-md">{transaction.category}</span>
                </>
              )}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
            <Amount value={transaction.amount} />
            <TransactionStatusBadge status={transaction.status} />
          </div>
        </div>

        {/* Bottom row — query count + flag button */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-neutral-50">
          <div className="flex items-center gap-2">
            {hasQueries && (
              <span className="inline-flex items-center gap-1 text-xs text-neutral-500">
                <MessageSquare className="w-3.5 h-3.5" />
                {transaction._count.queries} {transaction._count.queries === 1 ? "question" : "questions"}
                {hasOpenQueries && (
                  <span className="ml-1 w-1.5 h-1.5 rounded-full bg-warning-500 animate-pulse" />
                )}
              </span>
            )}
          </div>
          {transaction.status !== "RESOLVED" && (
            <button
              onClick={(e) => { e.stopPropagation(); onFlag?.(transaction); }}
              className={clsx(
                "text-xs font-medium px-2.5 py-1 rounded-lg transition-colors",
                transaction.status === "UNCLEAR"
                  ? "bg-warning-100 text-warning-700 hover:bg-warning-200"
                  : "text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 opacity-0 group-hover:opacity-100"
              )}
            >
              {transaction.status === "UNCLEAR" ? "View queries" : "Flag unclear"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// QUERY THREAD (inside transaction detail sheet)
// ─────────────────────────────────────────────

export function QueryThread({ query, onClose, currentUserId }) {
  return (
    <div className="rounded-xl border border-neutral-100 overflow-hidden">
      {/* Query header */}
      <div className="px-4 py-3 bg-neutral-50 border-b border-neutral-100 flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-neutral-800">{query.question}</p>
          {query.context && (
            <p className="text-xs text-neutral-500 mt-0.5 italic">Context: {query.context}</p>
          )}
          <p className="text-xs text-neutral-400 mt-1">
            Asked by {query.createdBy?.name} · {new Date(query.createdAt).toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <QueryStatusBadge status={query.status} />
          {query.status === "ANSWERED" && onClose && (
            <button
              onClick={() => onClose(query.id)}
              className="text-xs bg-primary-600 text-white px-2.5 py-1 rounded-lg hover:bg-primary-700 transition-colors font-medium"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Responses */}
      {query.responses?.length > 0 && (
        <div className="divide-y divide-neutral-50">
          {query.responses.map((resp) => (
            <div key={resp.id} className="px-4 py-3 bg-white">
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-full bg-success-100 flex items-center justify-center flex-shrink-0 text-xs font-semibold text-success-700">
                  {resp.respondedBy?.name?.[0]?.toUpperCase() || "?"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-neutral-800">{resp.respondedBy?.name}</span>
                    <span className="text-xs text-neutral-400">{new Date(resp.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-neutral-700 mt-1 leading-relaxed">{resp.responseText}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {query.responses?.length === 0 && (
        <div className="px-4 py-3 text-xs text-neutral-400 italic bg-white">
          Awaiting client response…
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// SKELETON CARDS
// ─────────────────────────────────────────────

export function TransactionCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-neutral-100 p-4 space-y-3 animate-skeleton-pulse">
      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1">
          <div className="h-4 w-48 bg-neutral-200 rounded" />
          <div className="h-3 w-32 bg-neutral-200 rounded" />
        </div>
        <div className="space-y-2 items-end flex flex-col">
          <div className="h-5 w-20 bg-neutral-200 rounded" />
          <div className="h-5 w-16 bg-neutral-200 rounded-full" />
        </div>
      </div>
      <div className="h-px bg-neutral-100" />
      <div className="h-3 w-24 bg-neutral-200 rounded" />
    </div>
  );
}
