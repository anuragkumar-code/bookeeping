"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Plus, Search, Filter, ArrowDownUp,
  HelpCircle, CheckCircle2, BarChart3,
  MessageSquare, X, ChevronDown, Loader2
} from "lucide-react";
import { useAuth } from "@/components/modules/auth/AuthContext";
import { TopBar } from "@/components/layout/TopBar";
import {
  Card, Button, Badge, EmptyState, StatCard, Input, Select, Textarea
} from "@/components/ui";
import { Sheet, SheetSection } from "@/components/ui/Sheet";
import {
  TransactionCard, TransactionCardSkeleton,
  TransactionStatusBadge, QueryThread, Amount
} from "@/components/modules/transaction/TransactionComponents";
import toast from "react-hot-toast";

const STATUS_FILTERS = [
  { value: "ALL",      label: "All" },
  { value: "UNCLEAR",  label: "Unclear" },
  { value: "CLEAR",    label: "Clear" },
  { value: "RESOLVED", label: "Resolved" },
];

export default function TransactionsPage() {
  const { currentOrg, user } = useAuth();

  // ── Client selector state ────────────────────────────────
  const [clients,        setClients]        = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);

  // ── Transaction list state ────────────────────────────────
  const [transactions,   setTransactions]   = useState([]);
  const [stats,          setStats]          = useState(null);
  const [loading,        setLoading]        = useState(false);
  const [loadingMore,    setLoadingMore]    = useState(false);
  const [page,           setPage]           = useState(1);
  const [hasMore,        setHasMore]        = useState(false);
  const [status,         setStatus]         = useState("ALL");
  const [search,         setSearch]         = useState("");
  const loaderRef = useRef(null);

  // ── Sheet states ─────────────────────────────────────────
  const [showCreate,       setShowCreate]       = useState(false);
  const [showDetail,       setShowDetail]       = useState(false);
  const [showFlag,         setShowFlag]         = useState(false);
  const [showAddQuery,     setShowAddQuery]     = useState(false);
  const [selectedTx,       setSelectedTx]       = useState(null);
  const [txDetail,         setTxDetail]         = useState(null);
  const [txDetailLoading,  setTxDetailLoading]  = useState(false);

  // ── Form states ───────────────────────────────────────────
  const [createForm, setCreateForm] = useState({
    date: new Date().toISOString().split("T")[0],
    amount: "", description: "", reference: "", category: "", notes: "",
  });
  const [flagForm,     setFlagForm]     = useState({ question: "", context: "" });
  const [addQueryForm, setAddQueryForm] = useState({ question: "", context: "" });
  const [submitting,   setSubmitting]   = useState(false);

  // ── Load clients ──────────────────────────────────────────
  useEffect(() => {
    if (!currentOrg) return;
    fetch(`/api/organizations/${currentOrg.id}/clients?limit=100`)
      .then((r) => r.json())
      .then((d) => {
        const list = d.data?.items || [];
        setClients(list);
        if (list.length > 0) setSelectedClient(list[0]);
      });
  }, [currentOrg]);

  // ── Load transactions ─────────────────────────────────────
  const loadTransactions = useCallback(async (pageNum = 1, append = false) => {
    if (!currentOrg || !selectedClient) return;
    pageNum === 1 ? setLoading(true) : setLoadingMore(true);

    try {
      const params = new URLSearchParams({
        clientId: selectedClient.id,
        status,
        search,
        page:  String(pageNum),
        limit: "15",
      });
      const res  = await fetch(`/api/organizations/${currentOrg.id}/transactions?${params}`);
      const data = await res.json();

      if (res.ok) {
        const items = data.data?.items || [];
        setTransactions((prev) => append ? [...prev, ...items] : items);
        setStats(data.data?.stats);
        setHasMore(data.data?.page < data.data?.totalPages);
        setPage(pageNum);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [currentOrg, selectedClient, status, search]);

  useEffect(() => {
    const t = setTimeout(() => loadTransactions(1, false), search ? 400 : 0);
    return () => clearTimeout(t);
  }, [loadTransactions]);

  // ── Infinite scroll ───────────────────────────────────────
  useEffect(() => {
    if (!loaderRef.current || !hasMore) return;
    const obs = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting && !loadingMore) loadTransactions(page + 1, true); },
      { threshold: 0.1 }
    );
    obs.observe(loaderRef.current);
    return () => obs.disconnect();
  }, [hasMore, loadingMore, page, loadTransactions]);

  // ── Open transaction detail ───────────────────────────────
  async function openDetail(tx) {
    setSelectedTx(tx);
    setShowDetail(true);
    setTxDetailLoading(true);
    try {
      const res = await fetch(
        `/api/organizations/${currentOrg.id}/transactions/${tx.id}?clientId=${selectedClient.id}`
      );
      if (res.ok) setTxDetail((await res.json()).data);
    } finally {
      setTxDetailLoading(false);
    }
  }

  // ── Create transaction ────────────────────────────────────
  async function handleCreate(e) {
    e.preventDefault();
    if (!createForm.description || !createForm.amount || !createForm.date) {
      toast.error("Please fill in required fields"); return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/organizations/${currentOrg.id}/transactions`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          clientId:    selectedClient.id,
          date:        new Date(createForm.date).toISOString(),
          amount:      parseFloat(createForm.amount),
          description: createForm.description,
          reference:   createForm.reference || undefined,
          category:    createForm.category  || undefined,
          notes:       createForm.notes     || undefined,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Failed");
      toast.success("Transaction created");
      setShowCreate(false);
      setCreateForm({ date: new Date().toISOString().split("T")[0], amount: "", description: "", reference: "", category: "", notes: "" });
      loadTransactions(1, false);
    } catch (err) { toast.error(err.message); }
    finally { setSubmitting(false); }
  }

  // ── Flag transaction ──────────────────────────────────────
  async function handleFlag(e) {
    e.preventDefault();
    if (!flagForm.question.trim()) { toast.error("Please enter a question"); return; }
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/organizations/${currentOrg.id}/transactions/${selectedTx.id}/flag`,
        {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ clientId: selectedClient.id, ...flagForm }),
        }
      );
      if (!res.ok) throw new Error((await res.json()).error || "Failed");
      toast.success("Transaction flagged — client notified");
      setShowFlag(false);
      setFlagForm({ question: "", context: "" });
      loadTransactions(1, false);
      if (showDetail && txDetail?.id === selectedTx.id) {
        openDetail(selectedTx);
      }
    } catch (err) { toast.error(err.message); }
    finally { setSubmitting(false); }
  }

  // ── Add follow-up query ───────────────────────────────────
  async function handleAddQuery(e) {
    e.preventDefault();
    if (!addQueryForm.question.trim()) { toast.error("Please enter a question"); return; }
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/organizations/${currentOrg.id}/transactions/${txDetail.id}/queries`,
        {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ clientId: selectedClient.id, ...addQueryForm }),
        }
      );
      if (!res.ok) throw new Error((await res.json()).error || "Failed");
      toast.success("Question added");
      setShowAddQuery(false);
      setAddQueryForm({ question: "", context: "" });
      openDetail(txDetail);
    } catch (err) { toast.error(err.message); }
    finally { setSubmitting(false); }
  }

  // ── Close a query ─────────────────────────────────────────
  async function handleCloseQuery(queryId) {
    try {
      const res = await fetch(
        `/api/organizations/${currentOrg.id}/transactions/${txDetail.id}/queries/${queryId}/close`,
        { method: "POST" }
      );
      if (!res.ok) throw new Error("Failed");
      toast.success("Query resolved");
      openDetail(txDetail);
      loadTransactions(1, false);
    } catch { toast.error("Failed to close query"); }
  }

  const CATEGORIES = ["Banking", "Payroll", "Expenses", "Revenue", "Tax", "Travel", "Office", "Other"];

  return (
    <>
      <TopBar
        title="Transactions"
        actions={
          <Button
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setShowCreate(true)}
            disabled={!selectedClient}
          >
            Add Transaction
          </Button>
        }
      />

      <div className="p-6 max-w-6xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">Transactions</h1>
            <p className="text-neutral-500 text-sm mt-1">
              Flag unclear transactions and collect client clarifications.
            </p>
          </div>

          {/* Client selector */}
          {clients.length > 0 && (
            <select
              className="text-sm border border-neutral-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 min-w-[200px]"
              value={selectedClient?.id || ""}
              onChange={(e) => {
                const c = clients.find((c) => c.id === e.target.value);
                setSelectedClient(c || null);
              }}
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          )}
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Total"    value={stats.total}          icon={BarChart3}   color="primary" />
            <StatCard label="Clear"    value={stats.clear}          icon={CheckCircle2} color="success" />
            <StatCard label="Unclear"  value={stats.unclear}        icon={HelpCircle}   color="warning" />
            <StatCard label="Resolved" value={stats.resolved}       icon={CheckCircle2} color="info" />
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search transactions…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {STATUS_FILTERS.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setStatus(value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  status === value
                    ? "bg-primary-600 text-white"
                    : "bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
                }`}
              >
                {label}
                {value === "UNCLEAR" && stats?.unclear > 0 && (
                  <span className="ml-1.5 bg-warning-200 text-warning-800 rounded-full px-1.5 py-0.5 text-[10px] font-bold">
                    {stats.unclear}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Transaction cards */}
        {!selectedClient ? (
          <EmptyState
            icon={BarChart3}
            title="No client selected"
            description="Select a client to view their transactions."
          />
        ) : loading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => <TransactionCardSkeleton key={i} />)}
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="No transactions"
            description={search || status !== "ALL" ? "No transactions match your filters." : "Add the first transaction for this client."}
            action={
              !search && status === "ALL" && (
                <Button icon={<Plus className="w-4 h-4" />} onClick={() => setShowCreate(true)}>
                  Add Transaction
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-3">
            {transactions.map((tx) => (
              <TransactionCard
                key={tx.id}
                transaction={tx}
                onClick={() => openDetail(tx)}
                onFlag={(tx) => { setSelectedTx(tx); setShowFlag(true); }}
              />
            ))}

            {/* Infinite scroll loader */}
            <div ref={loaderRef} className="flex justify-center py-3">
              {loadingMore && <Loader2 className="w-5 h-5 animate-spin text-neutral-400" />}
              {!hasMore && transactions.length > 0 && (
                <p className="text-xs text-neutral-300">All transactions loaded</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── CREATE TRANSACTION SHEET ── */}
      <Sheet
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Add Transaction"
        description={`Adding transaction for ${selectedClient?.name || "client"}`}
        width="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button loading={submitting} onClick={handleCreate}>Create Transaction</Button>
          </div>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <SheetSection title="Transaction Details">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Date *"
                  type="date"
                  value={createForm.date}
                  onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                />
                <Input
                  label="Amount * (use – for debits)"
                  type="number"
                  step="0.01"
                  placeholder="e.g. 1250.00 or -350.00"
                  value={createForm.amount}
                  onChange={(e) => setCreateForm({ ...createForm, amount: e.target.value })}
                />
              </div>
              <Input
                label="Description *"
                placeholder="e.g. Office supplies from Staples"
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Reference / Check #"
                  placeholder="e.g. CHK-1042"
                  value={createForm.reference}
                  onChange={(e) => setCreateForm({ ...createForm, reference: e.target.value })}
                />
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">Category</label>
                  <select
                    className="input"
                    value={createForm.category}
                    onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                  >
                    <option value="">Select category…</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">Notes</label>
                <textarea
                  className="input resize-none"
                  rows={2}
                  placeholder="Internal notes…"
                  value={createForm.notes}
                  onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                />
              </div>
            </div>
          </SheetSection>
        </form>
      </Sheet>

      {/* ── FLAG TRANSACTION SHEET ── */}
      <Sheet
        open={showFlag}
        onClose={() => { setShowFlag(false); setFlagForm({ question: "", context: "" }); }}
        title="Flag as Unclear"
        description="Ask the client a question about this transaction."
        width="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setShowFlag(false)}>Cancel</Button>
            <Button
              loading={submitting}
              onClick={handleFlag}
              icon={<HelpCircle className="w-4 h-4" />}
              className="bg-warning-600 hover:bg-warning-700 text-white focus:ring-warning-500"
            >
              Flag & Notify Client
            </Button>
          </div>
        }
      >
        {selectedTx && (
          <div className="space-y-4">
            {/* Transaction preview */}
            <div className="rounded-xl bg-neutral-50 border border-neutral-100 p-4">
              <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">Transaction</p>
              <p className="text-sm font-semibold text-neutral-800">{selectedTx.description}</p>
              <div className="flex items-center gap-3 mt-1">
                <Amount value={selectedTx.amount} />
                <span className="text-xs text-neutral-400">
                  {new Date(selectedTx.date).toLocaleDateString()}
                </span>
              </div>
            </div>

            <SheetSection title="Your Question">
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                    Question for client *
                  </label>
                  <textarea
                    className="input resize-none"
                    rows={3}
                    placeholder="e.g. Can you confirm what this payment was for? We need the vendor name and business purpose."
                    value={flagForm.question}
                    onChange={(e) => setFlagForm({ ...flagForm, question: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                    Additional context <span className="text-neutral-400 font-normal">(optional)</span>
                  </label>
                  <textarea
                    className="input resize-none"
                    rows={2}
                    placeholder="Any background info that helps the client understand what you need…"
                    value={flagForm.context}
                    onChange={(e) => setFlagForm({ ...flagForm, context: e.target.value })}
                  />
                </div>
              </div>
            </SheetSection>
          </div>
        )}
      </Sheet>

      {/* ── TRANSACTION DETAIL SHEET ── */}
      <Sheet
        open={showDetail}
        onClose={() => { setShowDetail(false); setTxDetail(null); setSelectedTx(null); }}
        title="Transaction Detail"
        description={selectedTx?.description}
        width="lg"
        footer={
          txDetail && txDetail.status !== "RESOLVED" ? (
            <div className="flex items-center justify-between">
              <TransactionStatusBadge status={txDetail.status} />
              <div className="flex gap-2">
                {txDetail.status === "UNCLEAR" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<MessageSquare className="w-4 h-4" />}
                    onClick={() => setShowAddQuery(true)}
                  >
                    Add Question
                  </Button>
                )}
                {txDetail.status === "CLEAR" && (
                  <Button
                    size="sm"
                    icon={<HelpCircle className="w-4 h-4" />}
                    className="bg-warning-600 hover:bg-warning-700 text-white"
                    onClick={() => { setSelectedTx(txDetail); setShowFlag(true); }}
                  >
                    Flag Unclear
                  </Button>
                )}
              </div>
            </div>
          ) : null
        }
      >
        {txDetailLoading ? (
          <div className="space-y-4">
            {[0,1,2].map(i => (
              <div key={i} className="h-20 bg-neutral-100 rounded-xl animate-skeleton-pulse" />
            ))}
          </div>
        ) : txDetail ? (
          <div className="space-y-5">
            {/* Transaction info */}
            <SheetSection title="Transaction Info">
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  { label: "Date",        value: new Date(txDetail.date).toLocaleDateString("en-US", { dateStyle: "long" }) },
                  { label: "Amount",      value: <Amount value={txDetail.amount} /> },
                  { label: "Status",      value: <TransactionStatusBadge status={txDetail.status} /> },
                  { label: "Source",      value: txDetail.source },
                  { label: "Reference",   value: txDetail.reference  || "—" },
                  { label: "Category",    value: txDetail.category   || "—" },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-neutral-50 rounded-lg p-3">
                    <p className="text-xs font-medium text-neutral-400 mb-1">{label}</p>
                    <div className="font-medium text-neutral-800">{value}</div>
                  </div>
                ))}
              </div>
              {txDetail.notes && (
                <div className="mt-3 p-3 bg-neutral-50 rounded-lg">
                  <p className="text-xs font-medium text-neutral-400 mb-1">Notes</p>
                  <p className="text-sm text-neutral-700">{txDetail.notes}</p>
                </div>
              )}
            </SheetSection>

            {/* Queries & Responses */}
            <SheetSection title={`Questions (${txDetail.queries?.length || 0})`}>
              {txDetail.queries?.length === 0 ? (
                <p className="text-sm text-neutral-400 italic">No questions yet.</p>
              ) : (
                <div className="space-y-3">
                  {txDetail.queries.map((query) => (
                    <QueryThread
                      key={query.id}
                      query={query}
                      onClose={handleCloseQuery}
                      currentUserId={user?.id}
                    />
                  ))}
                </div>
              )}
            </SheetSection>
          </div>
        ) : null}
      </Sheet>

      {/* ── ADD FOLLOW-UP QUERY SHEET ── */}
      <Sheet
        open={showAddQuery}
        onClose={() => { setShowAddQuery(false); setAddQueryForm({ question: "", context: "" }); }}
        title="Add Follow-up Question"
        description="Ask an additional question about this transaction."
        width="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setShowAddQuery(false)}>Cancel</Button>
            <Button loading={submitting} onClick={handleAddQuery} icon={<MessageSquare className="w-4 h-4" />}>
              Send Question
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Question *</label>
            <textarea
              className="input resize-none"
              rows={3}
              placeholder="Your follow-up question…"
              value={addQueryForm.question}
              onChange={(e) => setAddQueryForm({ ...addQueryForm, question: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Context <span className="text-neutral-400 font-normal">(optional)</span>
            </label>
            <textarea
              className="input resize-none"
              rows={2}
              placeholder="Additional context for the client…"
              value={addQueryForm.context}
              onChange={(e) => setAddQueryForm({ ...addQueryForm, context: e.target.value })}
            />
          </div>
        </div>
      </Sheet>
    </>
  );
}
