"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Search, Users, Building2, Phone, Mail, MoreHorizontal } from "lucide-react";
import { useAuth } from "@/components/modules/auth/AuthContext";
import { TopBar } from "@/components/layout/TopBar";
import { Card, Button, Badge, Avatar, Input, EmptyState, SkeletonCard } from "@/components/ui";
import { Sheet, SheetField, SheetSection } from "@/components/ui/Sheet";
import Link from "next/link";
import toast from "react-hot-toast";

export default function ClientsPage() {
  const { currentOrg } = useAuth();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", company: "", notes: "" });
  const [errors, setErrors] = useState({});

  const loadClients = useCallback(async () => {
    if (!currentOrg) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "20", page: "1" });
      if (search) params.set("search", search);

      const res = await fetch(`/api/organizations/${currentOrg.id}/clients?${params}`);
      const data = await res.json();
      setClients(data.data?.items || []);
      setPagination(data.data?.pagination);
    } finally {
      setLoading(false);
    }
  }, [currentOrg, search]);

  useEffect(() => {
    const t = setTimeout(loadClients, 300);
    return () => clearTimeout(t);
  }, [loadClients]);

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Invalid email";
    return e;
  }

  async function handleCreate(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setCreating(true);
    try {
      const res = await fetch(`/api/organizations/${currentOrg.id}/clients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create client");

      toast.success("Client created successfully");
      setShowCreate(false);
      setForm({ name: "", email: "", phone: "", company: "", notes: "" });
      setErrors({});
      loadClients();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <TopBar
        title="Clients"
        actions={
          <Button icon={<Plus className="w-4 h-4" />} size="sm" onClick={() => setShowCreate(true)}>
            Add Client
          </Button>
        }
      />

      <div className="p-6 max-w-6xl mx-auto space-y-5">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Clients</h1>
          <p className="text-neutral-500 text-sm mt-1">
            {pagination ? `${pagination.total} client${pagination.total !== 1 ? "s" : ""}` : "Loading..."}
          </p>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="block w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : clients.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No clients found"
            description={search ? "Try a different search term." : "Add your first client to get started."}
            action={
              !search && (
                <Button icon={<Plus className="w-4 h-4" />} onClick={() => setShowCreate(true)}>
                  Add Client
                </Button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {clients.map((client) => (
              <Link key={client.id} href={`/clients/${client.id}`}>
                <Card hover className="p-5 space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar name={client.name} size="md" />
                      <div className="min-w-0">
                        <p className="font-semibold text-neutral-900 text-sm truncate">{client.name}</p>
                        {client.company && (
                          <p className="text-xs text-neutral-400 flex items-center gap-1 mt-0.5 truncate">
                            <Building2 className="w-3 h-3 flex-shrink-0" />
                            {client.company}
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge variant={client.isActive ? "green" : "gray"}>
                      {client.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                      <span className="truncate">{client.email}</span>
                    </div>
                    {client.phone && (
                      <div className="flex items-center gap-2 text-xs text-neutral-500">
                        <Phone className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{client.phone}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-neutral-50 text-xs text-neutral-400">
                    <span>{client._count?.checklists || 0} checklists</span>
                    <span>{client._count?.documents || 0} documents</span>
                    <span>{client.clientUsers?.length || 0} users</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Create Client Sheet */}
      <Sheet
        open={showCreate}
        onClose={() => { setShowCreate(false); setErrors({}); }}
        title="Add New Client"
        description="Create a new client profile for your organization."
        width="md"
        footer={
          <div className="flex items-center justify-end gap-3">
            <Button variant="secondary" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button loading={creating} onClick={handleCreate}>Create Client</Button>
          </div>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <SheetSection title="Basic Information">
            <div className="space-y-4">
              <Input
                label="Client Name *"
                placeholder="e.g. Acme Corporation"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                error={errors.name}
              />
              <Input
                label="Email Address *"
                type="email"
                placeholder="client@company.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                error={errors.email}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Phone"
                  placeholder="+1 (555) 000-0000"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
                <Input
                  label="Company"
                  placeholder="Company name"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                />
              </div>
            </div>
          </SheetSection>

          <SheetSection title="Additional Notes">
            <textarea
              className="block w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
              placeholder="Internal notes about this client..."
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </SheetSection>
        </form>
      </Sheet>
    </>
  );
}
