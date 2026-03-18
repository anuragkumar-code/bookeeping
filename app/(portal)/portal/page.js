"use client";

import { useState, useEffect } from "react";
import {
  BookOpen, LogOut, Upload, CheckCircle2, Clock,
  XCircle, AlertCircle, FileText, ChevronDown, ChevronUp
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/modules/auth/AuthContext";
import { Badge, Card, Button, Skeleton, Avatar } from "@/components/ui";
import toast from "react-hot-toast";

const STATUS_CONFIG = {
  PENDING:  { label: "Pending",  color: "yellow", Icon: Clock },
  UPLOADED: { label: "Uploaded", color: "blue",   Icon: CheckCircle2 },
  APPROVED: { label: "Approved", color: "green",  Icon: CheckCircle2 },
  REJECTED: { label: "Rejected", color: "red",    Icon: XCircle },
  MISSING:  { label: "Missing",  color: "red",    Icon: AlertCircle },
};

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export default function PortalPage() {
  const { user, logout } = useAuth();
  const [checklists, setChecklists] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [clientId, setClientId]     = useState(null);
  const [orgId, setOrgId]           = useState(null);
  const [expanded, setExpanded]     = useState({});
  const [uploading, setUploading]   = useState({});

  useEffect(() => {
    async function loadPortalData() {
      try {
        // Get the client context for this user
        const meRes = await fetch("/api/portal/me");
        if (!meRes.ok) return;
        const meData = await meRes.json();
        const { clientId: cid, organizationId: oid } = meData.data;
        setClientId(cid);
        setOrgId(oid);

        // Load checklists
        const clRes = await fetch(`/api/portal/checklists?clientId=${cid}`);
        if (clRes.ok) {
          const clData = await clRes.json();
          const items = clData.data?.items || [];
          setChecklists(items);
          // Expand the first active checklist by default
          if (items.length > 0) {
            setExpanded({ [items[0].id]: true });
          }
        }
      } finally {
        setLoading(false);
      }
    }
    if (user) loadPortalData();
  }, [user]);

  async function handleUpload(requestId, checklistId, file) {
    if (!file) return;
    setUploading((prev) => ({ ...prev, [requestId]: true }));
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("documentRequestId", requestId);

      const res = await fetch(`/api/portal/upload?clientId=${clientId}&orgId=${orgId}`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      toast.success("Document uploaded successfully!");

      // Optimistically update status
      setChecklists((prev) =>
        prev.map((cl) =>
          cl.id !== checklistId ? cl : {
            ...cl,
            items: cl.items.map((item) =>
              item.documentRequest?.id !== requestId ? item : {
                ...item,
                documentRequest: { ...item.documentRequest, status: "UPLOADED" },
              }
            ),
          }
        )
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading((prev) => ({ ...prev, [requestId]: false }));
    }
  }

  const toggleExpand = (id) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  // Calculate overall progress across all checklists
  const totalItems = checklists.flatMap((cl) => cl.items || []);
  const doneItems  = totalItems.filter((i) =>
    ["UPLOADED", "APPROVED"].includes(i.documentRequest?.status)
  );
  const progressPct = totalItems.length > 0
    ? Math.round((doneItems.length / totalItems.length) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col">
      {/* Portal Top Bar */}
      <header className="bg-white border-b border-neutral-100 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-neutral-900 text-sm">BookkeepingOS</span>
            <span className="text-neutral-300 text-sm">·</span>
            <span className="text-sm text-neutral-500">Client Portal</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/portal" className="text-sm text-neutral-600 hover:text-neutral-900 font-medium">Documents</Link>
            <Link href="/portal/queries" className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
              Questions
            </Link>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-8 space-y-6">
        {/* Welcome card */}
        <Card className="p-6">
          <h1 className="text-xl font-bold text-neutral-900 mb-1">
            Welcome back, {user?.name?.split(" ")[0]}
          </h1>
          <p className="text-sm text-neutral-500 mb-5">
            Please upload the requested documents below. Your bookkeeper will review them once submitted.
          </p>

          {/* Progress bar */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-neutral-700">Overall Progress</span>
              <span className="text-sm font-semibold text-primary-600">{progressPct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-neutral-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-primary-500 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-xs text-neutral-400 mt-1.5">
              {doneItems.length} of {totalItems.length} documents submitted
            </p>
          </div>
        </Card>

        {/* Checklists */}
        {loading ? (
          <div className="space-y-4">
            {[0,1].map((i) => (
              <Card key={i} className="p-5 space-y-3">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-3 w-32" />
                <div className="space-y-2 mt-3">
                  {[0,1,2].map(j => <Skeleton key={j} className="h-14 rounded-lg" />)}
                </div>
              </Card>
            ))}
          </div>
        ) : checklists.length === 0 ? (
          <Card className="p-12 text-center">
            <FileText className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <h3 className="font-semibold text-neutral-700 mb-1">No document requests yet</h3>
            <p className="text-sm text-neutral-400">
              Your bookkeeper will send you a list of required documents here.
            </p>
          </Card>
        ) : (
          checklists.map((checklist) => {
            const isOpen = !!expanded[checklist.id];
            const total   = checklist.items?.length || 0;
            const done    = checklist.items?.filter((i) =>
              ["UPLOADED","APPROVED"].includes(i.documentRequest?.status)
            ).length || 0;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;

            return (
              <Card key={checklist.id} className="overflow-hidden">
                {/* Checklist header */}
                <button
                  className="w-full flex items-center gap-4 px-5 py-4 hover:bg-neutral-50 transition-colors text-left"
                  onClick={() => toggleExpand(checklist.id)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-neutral-900 text-sm">{checklist.title}</h3>
                      <Badge variant={
                        checklist.status === "COMPLETED" ? "green" :
                        checklist.status === "OVERDUE"   ? "red" : "yellow"
                      }>
                        {checklist.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-neutral-400">
                        {MONTHS[checklist.month - 1]} {checklist.year}
                      </span>
                      {checklist.dueDate && (
                        <span className="text-xs text-neutral-400">
                          Due {new Date(checklist.dueDate).toLocaleDateString()}
                        </span>
                      )}
                      <span className="text-xs font-medium text-primary-600">
                        {done}/{total} done
                      </span>
                    </div>
                  </div>

                  {/* Mini progress */}
                  <div className="w-16 hidden sm:block">
                    <div className="h-1.5 rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-primary-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {isOpen
                    ? <ChevronUp className="w-4 h-4 text-neutral-400 flex-shrink-0" />
                    : <ChevronDown className="w-4 h-4 text-neutral-400 flex-shrink-0" />}
                </button>

                {/* Checklist items */}
                {isOpen && (
                  <div className="border-t border-neutral-50 divide-y divide-neutral-50">
                    {checklist.items?.map((item) => {
                      const status = item.documentRequest?.status || "PENDING";
                      const conf   = STATUS_CONFIG[status] || STATUS_CONFIG.PENDING;
                      const StatusIcon = conf.Icon;
                      const reqId  = item.documentRequest?.id;
                      const isUploading = uploading[reqId];
                      const canUpload = status === "PENDING" || status === "MISSING" || status === "REJECTED";

                      return (
                        <div key={item.id} className="flex items-center gap-3 px-5 py-4">
                          <StatusIcon className={`w-4.5 h-4.5 flex-shrink-0 ${
                            status === "APPROVED" ? "text-success-500" :
                            status === "UPLOADED" ? "text-info-500" :
                            status === "REJECTED" ? "text-danger-500" :
                            "text-neutral-300"
                          }`} style={{ width: 18, height: 18 }} />

                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-neutral-800">
                              {item.label}
                              {item.isRequired && (
                                <span className="text-danger-400 ml-1 text-xs">Required</span>
                              )}
                            </p>
                            {item.description && (
                              <p className="text-xs text-neutral-400 mt-0.5">{item.description}</p>
                            )}
                            {status === "REJECTED" && item.documentRequest?.rejectionReason && (
                              <p className="text-xs text-danger-600 mt-0.5">
                                Reason: {item.documentRequest.rejectionReason}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Badge variant={conf.color}>{conf.label}</Badge>
                            {canUpload && reqId && (
                              <label className="cursor-pointer">
                                <input
                                  type="file"
                                  className="hidden"
                                  accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.doc,.docx,.csv"
                                  disabled={isUploading}
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) handleUpload(reqId, checklist.id, f);
                                    e.target.value = "";
                                  }}
                                />
                                <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${
                                  isUploading
                                    ? "bg-neutral-100 text-neutral-400 cursor-not-allowed"
                                    : "bg-primary-50 text-primary-700 hover:bg-primary-100"
                                }`}>
                                  <Upload className="w-3.5 h-3.5" />
                                  {isUploading ? "Uploading…" : "Upload"}
                                </span>
                              </label>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })
        )}
      </main>

      <footer className="py-6 text-center text-xs text-neutral-400">
        Powered by BookkeepingOS · Secure document portal
      </footer>
    </div>
  );
}
