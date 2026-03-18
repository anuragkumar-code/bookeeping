"use client";

import { useState, useEffect } from "react";
import {
  FileText, Search, Filter, CheckCircle2, XCircle,
  Clock, Download, Eye
} from "lucide-react";
import { useAuth } from "@/components/modules/auth/AuthContext";
import { TopBar } from "@/components/layout/TopBar";
import { Card, Badge, Button, EmptyState, Skeleton, Avatar } from "@/components/ui";
import toast from "react-hot-toast";

const STATUS_CONFIG = {
  PENDING:  { label: "Pending",  variant: "yellow" },
  UPLOADED: { label: "Uploaded", variant: "blue" },
  APPROVED: { label: "Approved", variant: "green" },
  REJECTED: { label: "Rejected", variant: "red" },
  MISSING:  { label: "Missing",  variant: "red" },
};

const FILE_ICONS = {
  "application/pdf":  "📄",
  "image/jpeg":       "🖼️",
  "image/png":        "🖼️",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "📊",
  "text/csv":         "📊",
};

export default function DocumentsPage() {
  const { currentOrg } = useAuth();
  const [docs, setDocs]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState("");
  const [filter, setFilter]   = useState("ALL");
  const [updating, setUpdating] = useState({});

  useEffect(() => {
    if (!currentOrg) return;
    loadDocuments();
  }, [currentOrg, filter]);

  async function loadDocuments() {
    setLoading(true);
    try {
      // Fetch docs across all clients in this org via a new summary endpoint
      const params = new URLSearchParams({ limit: "50" });
      if (filter !== "ALL") params.set("status", filter);
      if (search) params.set("search", search);

      const res = await fetch(`/api/organizations/${currentOrg.id}/documents?${params}`);
      if (res.ok) setDocs((await res.json()).data?.items || []);
    } finally {
      setLoading(false);
    }
  }

  async function handleAction(docId, clientId, action, reason) {
    setUpdating((p) => ({ ...p, [docId]: true }));
    try {
      const res = await fetch(
        `/api/organizations/${currentOrg.id}/clients/${clientId}/documents/${docId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: action === "approve" ? "APPROVED" : "REJECTED",
            ...(reason && { rejectionReason: reason }),
          }),
        }
      );
      if (!res.ok) throw new Error("Failed");
      toast.success(`Document ${action === "approve" ? "approved" : "rejected"}`);
      setDocs((prev) =>
        prev.map((d) =>
          d.id !== docId ? d : {
            ...d,
            status: action === "approve" ? "APPROVED" : "REJECTED",
          }
        )
      );
    } catch {
      toast.error("Action failed");
    } finally {
      setUpdating((p) => ({ ...p, [docId]: false }));
    }
  }

  const filtered = docs.filter((d) => {
    if (filter !== "ALL" && d.status !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        d.originalName?.toLowerCase().includes(q) ||
        d.client?.name?.toLowerCase().includes(q) ||
        d.uploadedBy?.name?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <>
      <TopBar title="Documents" />
      <div className="p-6 max-w-6xl mx-auto space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Documents</h1>
          <p className="text-neutral-500 text-sm mt-1">
            Review and approve documents uploaded by your clients.
          </p>
        </div>

        {/* Filters row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search documents or clients…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {["ALL", "UPLOADED", "APPROVED", "REJECTED", "PENDING"].map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filter === s
                    ? "bg-primary-600 text-white"
                    : "bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
                }`}
              >
                {s === "ALL" ? "All" : STATUS_CONFIG[s]?.label || s}
              </button>
            ))}
          </div>
        </div>

        {/* Documents list */}
        <Card className="overflow-hidden">
          {loading ? (
            <div className="divide-y divide-neutral-50">
              {[0,1,2,3,4].map(i => (
                <div key={i} className="flex items-center gap-4 px-5 py-4">
                  <Skeleton className="w-10 h-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-8 w-24 rounded-lg" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No documents found"
              description={
                filter !== "ALL"
                  ? `No ${filter.toLowerCase()} documents.`
                  : "Documents uploaded by clients will appear here."
              }
            />
          ) : (
            <div className="divide-y divide-neutral-50">
              {filtered.map((doc) => {
                const config = STATUS_CONFIG[doc.status] || STATUS_CONFIG.PENDING;
                const fileIcon = FILE_ICONS[doc.mimeType] || "📎";
                const isUpdating = updating[doc.id];

                return (
                  <div key={doc.id} className="flex items-center gap-4 px-5 py-4 hover:bg-neutral-50 transition-colors">
                    <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-xl flex-shrink-0">
                      {fileIcon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-neutral-800 truncate">{doc.originalName}</p>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-neutral-400">
                        {doc.client?.name && <span className="font-medium text-neutral-600">{doc.client.name}</span>}
                        <span>·</span>
                        <span>{doc.uploadedBy?.name}</span>
                        <span>·</span>
                        <span>{new Date(doc.uploadedAt || doc.createdAt).toLocaleDateString()}</span>
                        {doc.fileSize && (
                          <>
                            <span>·</span>
                            <span>{(doc.fileSize / 1024).toFixed(0)} KB</span>
                          </>
                        )}
                      </div>
                    </div>

                    <Badge variant={config.variant}>{config.label}</Badge>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {doc.storageUrl && (
                        <a
                          href={doc.storageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
                          title="View file"
                        >
                          <Eye className="w-4 h-4" />
                        </a>
                      )}
                      {doc.status === "UPLOADED" && (
                        <>
                          <Button
                            size="sm"
                            variant="success"
                            loading={isUpdating}
                            className="bg-success-600 text-white hover:bg-success-700 text-xs px-2.5 py-1 h-7"
                            onClick={() => handleAction(doc.id, doc.clientId, "approve")}
                            icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            loading={isUpdating}
                            className="text-xs px-2.5 py-1 h-7"
                            onClick={() => {
                              const reason = prompt("Rejection reason (optional):");
                              handleAction(doc.id, doc.clientId, "reject", reason);
                            }}
                            icon={<XCircle className="w-3.5 h-3.5" />}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
