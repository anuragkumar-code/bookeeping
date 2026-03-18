"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Shield, Building2, Users, FileText, TrendingUp,
  Search, ChevronRight, Activity, ToggleLeft, ToggleRight
} from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Card, StatCard, Badge, Avatar, Button, SkeletonCard, EmptyState, Input } from "@/components/ui";
import toast from "react-hot-toast";
import Link from "next/link";

export default function SuperAdminPage() {
  const [overview, setOverview] = useState(null);
  const [orgs, setOrgs]         = useState([]);
  const [users, setUsers]       = useState([]);
  const [tab, setTab]           = useState("orgs");
  const [search, setSearch]     = useState("");
  const [loading, setLoading]   = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [overviewRes, orgsRes, usersRes] = await Promise.all([
        fetch("/api/superadmin?endpoint=overview"),
        fetch(`/api/superadmin?endpoint=orgs&search=${encodeURIComponent(search)}`),
        fetch(`/api/superadmin?endpoint=users&search=${encodeURIComponent(search)}`),
      ]);
      if (overviewRes.ok) setOverview((await overviewRes.json()).data);
      if (orgsRes.ok)     setOrgs((await orgsRes.json()).data?.items || []);
      if (usersRes.ok)    setUsers((await usersRes.json()).data?.items || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(loadData, 300);
    return () => clearTimeout(t);
  }, [loadData]);

  async function toggleOrg(orgId, currentState) {
    try {
      const res = await fetch(`/api/superadmin/orgs/${orgId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentState }),
      });
      if (!res.ok) throw new Error("Failed");
      toast.success(`Organization ${!currentState ? "activated" : "deactivated"}`);
      loadData();
    } catch {
      toast.error("Action failed");
    }
  }

  async function toggleUser(userId, currentState) {
    try {
      const res = await fetch(`/api/superadmin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentState }),
      });
      if (!res.ok) throw new Error("Failed");
      toast.success(`User ${!currentState ? "activated" : "deactivated"}`);
      loadData();
    } catch {
      toast.error("Action failed");
    }
  }

  const ROLE_BADGE = {
    SUPERADMIN: "purple",
    OWNER:      "purple",
    ADMIN:      "blue",
    EMPLOYEE:   "gray",
    CLIENT:     "green",
  };

  return (
    <>
      <TopBar title="SuperAdmin — Platform Overview" />

      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">Platform Overview</h1>
            <p className="text-sm text-neutral-500">Full visibility across all organizations and users.</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
          ) : overview ? (
            <>
              <StatCard label="Total Orgs"     value={overview.stats.totalOrgs}     icon={Building2}   color="primary" />
              <StatCard label="Active Orgs"    value={overview.stats.activeOrgs}    icon={Activity}    color="success" />
              <StatCard label="Total Users"    value={overview.stats.totalUsers}    icon={Users}       color="info" />
              <StatCard label="Total Clients"  value={overview.stats.totalClients}  icon={Users}       color="warning" />
              <StatCard label="Total Documents"value={overview.stats.totalDocuments}icon={FileText}    color="danger" />
            </>
          ) : null}
        </div>

        {/* Tabs + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex gap-1">
            {["orgs", "users"].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                  tab === t
                    ? "bg-primary-600 text-white"
                    : "text-neutral-600 hover:bg-neutral-100"
                }`}
              >
                {t === "orgs" ? "Organizations" : "Users"}
              </button>
            ))}
          </div>
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder={`Search ${tab}…`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-200 bg-white placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Organizations Table */}
        {tab === "orgs" && (
          <Card className="overflow-hidden">
            <div className="px-5 py-3.5 border-b border-neutral-50">
              <h3 className="font-semibold text-sm text-neutral-900">
                All Organizations ({orgs.length})
              </h3>
            </div>
            {loading ? (
              <div className="p-4 space-y-3">
                {[0,1,2,3].map(i => <SkeletonCard key={i} />)}
              </div>
            ) : orgs.length === 0 ? (
              <EmptyState icon={Building2} title="No organizations found" />
            ) : (
              <div className="divide-y divide-neutral-50">
                {orgs.map((org) => {
                  const owner = org.members?.[0]?.user;
                  return (
                    <div key={org.id} className="flex items-center gap-4 px-5 py-4 hover:bg-neutral-50 transition-colors">
                      <div className="w-9 h-9 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-4.5 h-4.5 text-primary-600" style={{ width: 18, height: 18 }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-neutral-800 truncate">{org.name}</p>
                          <Badge variant={org.isActive ? "green" : "red"}>
                            {org.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="text-xs text-neutral-400">/{org.slug}</span>
                          {owner && (
                            <span className="text-xs text-neutral-400">
                              Owner: {owner.name}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 flex-shrink-0 text-xs text-neutral-400">
                        <span>{org._count?.members ?? 0} members</span>
                        <span>{org._count?.clients ?? 0} clients</span>
                        <span className="hidden md:inline">
                          {new Date(org.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <button
                        onClick={() => toggleOrg(org.id, org.isActive)}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
                        title={org.isActive ? "Deactivate" : "Activate"}
                      >
                        {org.isActive
                          ? <ToggleRight className="w-5 h-5 text-success-500" />
                          : <ToggleLeft className="w-5 h-5" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}

        {/* Users Table */}
        {tab === "users" && (
          <Card className="overflow-hidden">
            <div className="px-5 py-3.5 border-b border-neutral-50">
              <h3 className="font-semibold text-sm text-neutral-900">
                All Users ({users.length})
              </h3>
            </div>
            {loading ? (
              <div className="p-4 space-y-3">
                {[0,1,2,3].map(i => <SkeletonCard key={i} />)}
              </div>
            ) : users.length === 0 ? (
              <EmptyState icon={Users} title="No users found" />
            ) : (
              <div className="divide-y divide-neutral-50">
                {users.map((u) => (
                  <div key={u.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-neutral-50 transition-colors">
                    <Avatar name={u.name} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-neutral-800 truncate">{u.name}</p>
                        {!u.isActive && <Badge variant="red">Suspended</Badge>}
                      </div>
                      <p className="text-xs text-neutral-400 truncate">{u.email}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <Badge variant={ROLE_BADGE[u.role] || "gray"}>{u.role}</Badge>
                      <span className="text-xs text-neutral-400 hidden md:inline">
                        {u._count?.orgMemberships ?? 0} org{u._count?.orgMemberships !== 1 ? "s" : ""}
                      </span>
                      {u.lastLoginAt && (
                        <span className="text-xs text-neutral-400 hidden lg:inline">
                          {new Date(u.lastLoginAt).toLocaleDateString()}
                        </span>
                      )}
                      {u.role !== "SUPERADMIN" && (
                        <button
                          onClick={() => toggleUser(u.id, u.isActive)}
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
                          title={u.isActive ? "Suspend" : "Activate"}
                        >
                          {u.isActive
                            ? <ToggleRight className="w-5 h-5 text-success-500" />
                            : <ToggleLeft className="w-5 h-5" />}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
