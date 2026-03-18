"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft, Plus, Upload, CheckSquare, FileText,
  Mail, Phone, Building2, MoreHorizontal, CheckCircle2,
  Clock, XCircle, AlertCircle
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/modules/auth/AuthContext";
import { TopBar } from "@/components/layout/TopBar";
import { Card, Button, Badge, Avatar, EmptyState, Skeleton } from "@/components/ui";
import { Sheet, SheetSection, SheetField } from "@/components/ui/Sheet";
import toast from "react-hot-toast";

const DOC_STATUS_CONFIG = {
  PENDING:  { label: "Pending",  icon: Clock,         variant: "yellow", iconClass: "text-warning-500" },
  UPLOADED: { label: "Uploaded", icon: CheckCircle2,  variant: "blue",   iconClass: "text-info-500" },
  APPROVED: { label: "Approved", icon: CheckCircle2,  variant: "green",  iconClass: "text-success-500" },
  REJECTED: { label: "Rejected", icon: XCircle,       variant: "red",    iconClass: "text-danger-500" },
  MISSING:  { label: "Missing",  icon: AlertCircle,   variant: "red",    iconClass: "text-danger-500" },
};

export default function ClientDetailPage() {
  const { clientId } = useParams();
  const { currentOrg } = useAuth();
  const [client, setClient] = useState(null);
  const [checklists, setChecklists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("checklists");
  const [showChecklist, setShowChecklist] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [creatingChecklist, setCreatingChecklist] = useState(false);
  const [docTypes, setDocTypes] = useState([]);

  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const now = new Date();
  const [checklistForm, setChecklistForm] = useState({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    title: "",
    items: [{ label: "", isRequired: true, documentTypeId: "" }],
  });

  useEffect(() => {
    if (!currentOrg || !clientId) return;
    async function load() {
      try {
        const [clientRes, checklistRes, docTypesRes] = await Promise.all([
          fetch(`/api/organizations/${currentOrg.id}/clients/${clientId}`),
          fetch(`/api/organizations/${currentOrg.id}/clients/${clientId}/checklists?limit=20`),
          fetch("/api/document-types"),
        ]);
        if (clientRes.ok) setClient((await clientRes.json()).data);
        if (checklistRes.ok) setChecklists((await checklistRes.json()).data?.items || []);
        if (docTypesRes.ok) setDocTypes((await docTypesRes.json()).data || []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [currentOrg, clientId]);

  async function handleCreateChecklist(e) {
    e.preventDefault();
    if (!checklistForm.title || checklistForm.items.every((i) => !i.label)) {
      toast.error("Please fill in required fields"); return;
    }
    setCreatingChecklist(true);
    try {
      const res = await fetch(
        `/api/organizations/${currentOrg.id}/clients/${clientId}/checklists`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...checklistForm,
            items: checklistForm.items.filter((i) => i.label.trim()),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create checklist");
      toast.success("Checklist created!");
      setShowChecklist(false);
      setChecklists((prev) => [data.data, ...prev]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreatingChecklist(false);
    }
  }

  async function handleUpload(e) {
    e.preventDefault();
    if (!uploadFile) { toast.error("Please select a file"); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", uploadFile);
      if (selectedRequest?.requestId) fd.append("documentRequestId", selectedRequest.requestId);

      const res = await fetch(
        `/api/organizations/${currentOrg.id}/clients/${clientId}/documents`,
        { method: "POST", body: fd }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      toast.success("Document uploaded!");
      setShowUpload(false);
      setUploadFile(null);
      // Refresh checklists to show updated status
      const checkRes = await fetch(`/api/organizations/${currentOrg.id}/clients/${clientId}/checklists?limit=20`);
      if (checkRes.ok) setChecklists((await checkRes.json()).data?.items || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  }

  if (loading) {
    return (
      <>
        <TopBar title="Loading..." />
        <div className="p-6 space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <div className="grid grid-cols-3 gap-4">
            {[0,1,2].map(i => <Skeleton key={i} className="h-28 rounded-xl" />)}
          </div>
        </div>
      </>
    );
  }

  if (!client) return <div className="p-6">Client not found.</div>;

  return (
    <>
      <TopBar
        breadcrumbs={[
          { label: "Clients", href: "/clients" },
          { label: client.name },
        ]}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" icon={<Plus className="w-4 h-4" />} onClick={() => setShowChecklist(true)}>
              New Checklist
            </Button>
            <Button size="sm" icon={<Upload className="w-4 h-4" />} onClick={() => { setSelectedRequest(null); setShowUpload(true); }}>
              Upload Doc
            </Button>
          </div>
        }
      />

      <div className="p-6 max-w-6xl mx-auto space-y-5">
        {/* Client header card */}
        <Card className="p-5">
          <div className="flex items-start gap-4">
            <Avatar name={client.name} size="lg" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-xl font-bold text-neutral-900">{client.name}</h1>
                <Badge variant={client.isActive ? "green" : "gray"}>
                  {client.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="flex items-center gap-4 mt-2 flex-wrap">
                {client.company && (
                  <span className="flex items-center gap-1.5 text-sm text-neutral-500">
                    <Building2 className="w-3.5 h-3.5" /> {client.company}
                  </span>
                )}
                <span className="flex items-center gap-1.5 text-sm text-neutral-500">
                  <Mail className="w-3.5 h-3.5" /> {client.email}
                </span>
                {client.phone && (
                  <span className="flex items-center gap-1.5 text-sm text-neutral-500">
                    <Phone className="w-3.5 h-3.5" /> {client.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-neutral-100">
          {[
            { id: "checklists", label: "Checklists", icon: CheckSquare },
            { id: "documents",  label: "Documents",  icon: FileText },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                activeTab === id
                  ? "border-primary-600 text-primary-700"
                  : "border-transparent text-neutral-500 hover:text-neutral-700"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Checklists Tab */}
        {activeTab === "checklists" && (
          <div className="space-y-4">
            {checklists.length === 0 ? (
              <EmptyState
                icon={CheckSquare}
                title="No checklists yet"
                description="Create a monthly checklist to request documents from this client."
                action={
                  <Button icon={<Plus className="w-4 h-4" />} onClick={() => setShowChecklist(true)}>
                    Create Checklist
                  </Button>
                }
              />
            ) : (
              checklists.map((cl) => (
                <Card key={cl.id} className="overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-50">
                    <div>
                      <h3 className="font-semibold text-neutral-900 text-sm">{cl.title}</h3>
                      <p className="text-xs text-neutral-400 mt-0.5">
                        {MONTHS[cl.month - 1]} {cl.year}
                        {cl.dueDate && ` · Due ${new Date(cl.dueDate).toLocaleDateString()}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-neutral-400">
                        {cl.stats?.completed}/{cl.stats?.total} completed
                      </span>
                      <Badge variant={cl.status === "COMPLETED" ? "green" : cl.status === "OVERDUE" ? "red" : "yellow"}>
                        {cl.status}
                      </Badge>
                    </div>
                  </div>

                  <div className="divide-y divide-neutral-50">
                    {cl.items?.map((item) => {
                      const status = item.documentRequest?.status || "PENDING";
                      const config = DOC_STATUS_CONFIG[status] || DOC_STATUS_CONFIG.PENDING;
                      const StatusIcon = config.icon;

                      return (
                        <div key={item.id} className="flex items-center gap-3 px-5 py-3 hover:bg-neutral-50/50">
                          <StatusIcon className={`w-4 h-4 flex-shrink-0 ${config.iconClass}`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-neutral-800 font-medium">
                              {item.label}
                              {item.isRequired && <span className="text-danger-500 ml-1">*</span>}
                            </p>
                            {item.description && (
                              <p className="text-xs text-neutral-400 truncate">{item.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={config.variant}>{config.label}</Badge>
                            {status === "PENDING" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setSelectedRequest({ requestId: item.documentRequest?.id, label: item.label });
                                  setShowUpload(true);
                                }}
                              >
                                Upload
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Documents Tab */}
        {activeTab === "documents" && (
          <DocumentsList orgId={currentOrg?.id} clientId={clientId} />
        )}
      </div>

      {/* Create Checklist Sheet */}
      <Sheet
        open={showChecklist}
        onClose={() => setShowChecklist(false)}
        title="Create Checklist"
        description={`Request monthly documents from ${client.name}`}
        width="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setShowChecklist(false)}>Cancel</Button>
            <Button loading={creatingChecklist} onClick={handleCreateChecklist}>Create Checklist</Button>
          </div>
        }
      >
        <form onSubmit={handleCreateChecklist} className="space-y-5">
          <SheetSection title="Checklist Details">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">Month</label>
                  <select
                    className="input"
                    value={checklistForm.month}
                    onChange={(e) => setChecklistForm({ ...checklistForm, month: parseInt(e.target.value) })}
                  >
                    {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">Year</label>
                  <select
                    className="input"
                    value={checklistForm.year}
                    onChange={(e) => setChecklistForm({ ...checklistForm, year: parseInt(e.target.value) })}
                  >
                    {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">Title</label>
                <input
                  className="input"
                  placeholder={`Monthly Bookkeeping - ${MONTHS[checklistForm.month - 1]} ${checklistForm.year}`}
                  value={checklistForm.title}
                  onChange={(e) => setChecklistForm({ ...checklistForm, title: e.target.value })}
                />
              </div>
            </div>
          </SheetSection>

          <SheetSection title="Document Items">
            <div className="space-y-2.5">
              {checklistForm.items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    className="input flex-1"
                    placeholder={`Document ${idx + 1} (e.g. Bank Statement)`}
                    value={item.label}
                    onChange={(e) => {
                      const items = [...checklistForm.items];
                      items[idx] = { ...items[idx], label: e.target.value };
                      setChecklistForm({ ...checklistForm, items });
                    }}
                  />
                  <label className="flex items-center gap-1.5 text-xs text-neutral-500 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={item.isRequired}
                      onChange={(e) => {
                        const items = [...checklistForm.items];
                        items[idx] = { ...items[idx], isRequired: e.target.checked };
                        setChecklistForm({ ...checklistForm, items });
                      }}
                    />
                    Required
                  </label>
                  {checklistForm.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setChecklistForm({ ...checklistForm, items: checklistForm.items.filter((_, i) => i !== idx) })}
                      className="text-neutral-400 hover:text-danger-500 transition-colors text-sm px-1"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setChecklistForm({ ...checklistForm, items: [...checklistForm.items, { label: "", isRequired: true }] })}
                className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium mt-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add item
              </button>
            </div>
          </SheetSection>
        </form>
      </Sheet>

      {/* Upload Document Sheet */}
      <Sheet
        open={showUpload}
        onClose={() => { setShowUpload(false); setUploadFile(null); }}
        title="Upload Document"
        description={selectedRequest ? `Uploading for: ${selectedRequest.label}` : "Upload a document for this client"}
        width="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setShowUpload(false)}>Cancel</Button>
            <Button loading={uploading} onClick={handleUpload} icon={<Upload className="w-4 h-4" />}>
              Upload
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
              uploadFile ? "border-primary-300 bg-primary-50" : "border-neutral-200 hover:border-neutral-300"
            }`}
          >
            <Upload className="w-8 h-8 text-neutral-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-neutral-700">
              {uploadFile ? uploadFile.name : "Drop file here or click to browse"}
            </p>
            <p className="text-xs text-neutral-400 mt-1">
              {uploadFile
                ? `${(uploadFile.size / 1024 / 1024).toFixed(2)} MB`
                : "PDF, images, Excel, Word up to 25MB"}
            </p>
            <input
              type="file"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              style={{ position: "relative" }}
              accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.doc,.docx,.csv"
              onChange={(e) => setUploadFile(e.target.files[0] || null)}
            />
          </div>

          <div className="relative">
            <input
              type="file"
              id="file-input"
              className="hidden"
              accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.doc,.docx,.csv"
              onChange={(e) => setUploadFile(e.target.files[0] || null)}
            />
            <label htmlFor="file-input">
              <Button variant="secondary" className="w-full cursor-pointer" as="span">
                Choose File
              </Button>
            </label>
          </div>
        </div>
      </Sheet>
    </>
  );
}

function DocumentsList({ orgId, clientId }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orgId || !clientId) return;
    fetch(`/api/organizations/${orgId}/clients/${clientId}/documents?limit=20`)
      .then((r) => r.json())
      .then((d) => setDocs(d.data?.items || []))
      .finally(() => setLoading(false));
  }, [orgId, clientId]);

  if (loading) return <div className="space-y-2">{[0,1,2].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>;
  if (!docs.length) return <EmptyState icon={FileText} title="No documents yet" description="Upload documents or request them via a checklist." />;

  return (
    <div className="space-y-2">
      {docs.map((doc) => {
        const config = DOC_STATUS_CONFIG[doc.status] || DOC_STATUS_CONFIG.PENDING;
        const StatusIcon = config.icon;
        return (
          <Card key={doc.id} className="flex items-center gap-4 px-5 py-3.5">
            <div className="w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center flex-shrink-0">
              <FileText className="w-4.5 h-4.5 text-neutral-500" style={{ width: 18, height: 18 }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-neutral-800 truncate">{doc.originalName}</p>
              <p className="text-xs text-neutral-400">
                {doc.uploadedBy?.name} · {new Date(doc.uploadedAt).toLocaleDateString()}
                {doc.fileSize && ` · ${(doc.fileSize / 1024).toFixed(0)} KB`}
              </p>
            </div>
            <Badge variant={config.variant}>{config.label}</Badge>
          </Card>
        );
      })}
    </div>
  );
}
