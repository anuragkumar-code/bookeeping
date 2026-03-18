"use client";

import { useState, useEffect } from "react";
import {
  BookOpen, LogOut, MessageSquare, CheckCircle2,
  TrendingUp, TrendingDown, Minus, ChevronDown,
  ChevronUp, Send, Loader2, Clock, CheckCheck
} from "lucide-react";
import { useAuth } from "@/components/modules/auth/AuthContext";
import { Badge, Card, Button, Skeleton } from "@/components/ui";
import Link from "next/link";
import toast from "react-hot-toast";

function Amount({ value }) {
  const num = parseFloat(value);
  const abs = Math.abs(num).toLocaleString("en-US", { minimumFractionDigits: 2 });
  const isNeg = num < 0;
  return (
    <span className={`inline-flex items-center gap-1 font-semibold tabular-nums text-sm ${
      isNeg ? "text-danger-600" : "text-success-700"
    }`}>
      {isNeg ? <TrendingDown className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
      ${abs}
    </span>
  );
}

function QueryStatusBadge({ status }) {
  const map = {
    PENDING:  { label: "Awaiting your reply", color: "bg-warning-100 text-warning-700", Icon: Clock },
    ANSWERED: { label: "Answered",             color: "bg-info-100 text-info-700",       Icon: CheckCircle2 },
    CLOSED:   { label: "Resolved",             color: "bg-neutral-100 text-neutral-600", Icon: CheckCheck },
  };
  const cfg  = map[status] || map.PENDING;
  const Icon = cfg.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.color}`}>
      <Icon className="w-3 h-3" /> {cfg.label}
    </span>
  );
}

export default function PortalQueriesPage() {
  const { user, logout } = useAuth();
  const [queries,   setQueries]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [expanded,  setExpanded]  = useState({});
  const [responses, setResponses] = useState({});
  const [sending,   setSending]   = useState({});

  useEffect(() => {
    loadQueries();
  }, []);

  async function loadQueries() {
    setLoading(true);
    try {
      const res = await fetch("/api/portal/queries");
      if (res.ok) setQueries((await res.json()).data || []);
    } finally {
      setLoading(false);
    }
  }

  async function handleRespond(queryId) {
    const text = responses[queryId]?.trim();
    if (!text) { toast.error("Please enter a response"); return; }

    setSending((p) => ({ ...p, [queryId]: true }));
    try {
      const res = await fetch(`/api/portal/queries/${queryId}/respond`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ responseText: text }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Failed");
      toast.success("Response submitted! Your bookkeeper will review it.");
      setResponses((p) => ({ ...p, [queryId]: "" }));
      loadQueries();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending((p) => ({ ...p, [queryId]: false }));
    }
  }

  const toggle = (id) => setExpanded((p) => ({ ...p, [id]: !p[id] }));

  const pendingCount  = queries.filter((q) => q.status === "PENDING").length;
  const answeredCount = queries.filter((q) => q.status === "ANSWERED").length;

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-neutral-100 px-4 py-3 sticky top-0 z-20">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-neutral-900 text-sm">BookkeepingOS</span>
            <span className="text-neutral-300">·</span>
            <span className="text-sm text-neutral-500">Clarifications</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/portal"
              className="text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              Documents
            </Link>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 space-y-5">
        {/* Summary */}
        <div>
          <h1 className="text-xl font-bold text-neutral-900">Transaction Questions</h1>
          <p className="text-sm text-neutral-500 mt-1">
            Your bookkeeper needs clarification on the following transactions.
          </p>
        </div>

        {/* Summary pills */}
        {!loading && queries.length > 0 && (
          <div className="flex gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-warning-100 text-warning-700 text-xs font-semibold">
              <Clock className="w-3.5 h-3.5" /> {pendingCount} pending
            </span>
            {answeredCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-info-100 text-info-700 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> {answeredCount} answered
              </span>
            )}
          </div>
        )}

        {/* Query list */}
        {loading ? (
          <div className="space-y-4">
            {[0,1,2].map((i) => (
              <Card key={i} className="p-5 space-y-3">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-16 w-full rounded-lg" />
              </Card>
            ))}
          </div>
        ) : queries.length === 0 ? (
          <Card className="p-12 text-center">
            <CheckCircle2 className="w-10 h-10 text-success-400 mx-auto mb-3" />
            <h3 className="font-semibold text-neutral-700 mb-1">All caught up!</h3>
            <p className="text-sm text-neutral-400">
              No pending questions from your bookkeeper right now.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {queries.map((query) => {
              const isOpen   = !!expanded[query.id];
              const isPending = query.status === "PENDING";
              const tx       = query.transaction;

              return (
                <Card
                  key={query.id}
                  className={`overflow-hidden transition-all ${
                    isPending ? "border-warning-200 ring-1 ring-warning-100" : ""
                  }`}
                >
                  {/* Collapsed header */}
                  <button
                    className="w-full flex items-start gap-4 px-5 py-4 text-left hover:bg-neutral-50 transition-colors"
                    onClick={() => toggle(query.id)}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      isPending ? "bg-warning-100" : "bg-neutral-100"
                    }`}>
                      <MessageSquare className={`w-4.5 h-4.5 ${
                        isPending ? "text-warning-600" : "text-neutral-400"
                      }`} style={{ width: 18, height: 18 }} />
                    </div>

                    <div className="flex-1 min-w-0">
                      {/* Transaction ref */}
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className="text-xs bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded-md font-mono">
                          {new Date(tx.date).toLocaleDateString()}
                        </span>
                        <Amount value={tx.amount} />
                        {tx.category && (
                          <span className="text-xs bg-neutral-100 text-neutral-500 px-1.5 py-0.5 rounded">
                            {tx.category}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-neutral-600 truncate mb-1.5">{tx.description}</p>
                      <p className="text-sm font-semibold text-neutral-900 leading-snug">
                        "{query.question}"
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <QueryStatusBadge status={query.status} />
                        <span className="text-xs text-neutral-400">
                          from {query.createdBy?.name} · {new Date(query.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex-shrink-0 mt-1">
                      {isOpen
                        ? <ChevronUp className="w-4 h-4 text-neutral-400" />
                        : <ChevronDown className="w-4 h-4 text-neutral-400" />}
                    </div>
                  </button>

                  {/* Expanded detail */}
                  {isOpen && (
                    <div className="border-t border-neutral-100 bg-neutral-50/50">
                      {/* Context */}
                      {query.context && (
                        <div className="px-5 py-3 border-b border-neutral-100">
                          <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-1">Context</p>
                          <p className="text-sm text-neutral-600">{query.context}</p>
                        </div>
                      )}

                      {/* Prior responses */}
                      {query.responses?.length > 0 && (
                        <div className="px-5 py-3 border-b border-neutral-100 space-y-2">
                          <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                            Previous Responses
                          </p>
                          {query.responses.map((resp) => (
                            <div key={resp.id} className="bg-white rounded-lg p-3 border border-neutral-100">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs font-semibold text-neutral-700">
                                  {resp.respondedBy?.name}
                                </span>
                                <span className="text-xs text-neutral-400">
                                  {new Date(resp.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-sm text-neutral-700">{resp.responseText}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Response input */}
                      {isPending && (
                        <div className="px-5 py-4">
                          <label className="block text-sm font-semibold text-neutral-700 mb-2">
                            Your Response
                          </label>
                          <textarea
                            className="block w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none transition-colors"
                            rows={3}
                            placeholder="Type your answer here… Be as specific as possible to help your bookkeeper."
                            value={responses[query.id] || ""}
                            onChange={(e) => setResponses((p) => ({ ...p, [query.id]: e.target.value }))}
                          />
                          <div className="flex items-center justify-between mt-3">
                            <p className="text-xs text-neutral-400">
                              Your response will be sent directly to your bookkeeper.
                            </p>
                            <button
                              onClick={() => handleRespond(query.id)}
                              disabled={sending[query.id] || !responses[query.id]?.trim()}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {sending[query.id]
                                ? <Loader2 className="w-4 h-4 animate-spin" />
                                : <Send className="w-4 h-4" />}
                              {sending[query.id] ? "Sending…" : "Submit Response"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </main>

      <footer className="py-6 text-center text-xs text-neutral-400">
        Powered by BookkeepingOS · Secure client portal
      </footer>
    </div>
  );
}
