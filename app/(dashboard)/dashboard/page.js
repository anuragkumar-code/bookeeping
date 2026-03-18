"use client";

import { useEffect, useState } from "react";
import { Users, FileText, CheckSquare, AlertTriangle, Plus, ArrowRight } from "lucide-react";
import { useAuth } from "@/components/modules/auth/AuthContext";
import { TopBar } from "@/components/layout/TopBar";
import { StatCard, SkeletonCard, Card, Badge, Avatar, Button, EmptyState } from "@/components/ui";
import Link from "next/link";
import { clsx } from "clsx";

const STATUS_BADGE = {
  PENDING:  { label: "Pending",  variant: "yellow" },
  UPLOADED: { label: "Uploaded", variant: "blue" },
  APPROVED: { label: "Approved", variant: "green" },
  REJECTED: { label: "Rejected", variant: "red" },
  MISSING:  { label: "Missing",  variant: "red" },
};

export default function DashboardPage() {
  const { user, currentOrg } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentClients, setRecentClients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentOrg) return;

    async function load() {
      try {
        const [clientsRes] = await Promise.all([
          fetch(`/api/organizations/${currentOrg.id}/clients?limit=5`),
        ]);

        const clientsData = await clientsRes.json();
        const clients = clientsData.data?.items || [];
        setRecentClients(clients);

        setStats({
          totalClients: clientsData.data?.pagination?.total || 0,
          activeClients: clients.filter((c) => c.isActive).length,
          pendingDocs: 0,
          missingDocs: 0,
        });
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [currentOrg]);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <>
      <TopBar
        title="Dashboard"
        actions={
          <Link href="/clients">
            <Button icon={<Plus className="w-4 h-4" />} size="sm">
              New Client
            </Button>
          </Link>
        }
      />

      <div className="p-6 space-y-6 max-w-6xl mx-auto">
        {/* Greeting */}
        <div>
          <h2 className="text-2xl font-bold text-neutral-900">
            {greeting()}, {user?.name?.split(" ")[0]} 👋
          </h2>
          <p className="text-neutral-500 text-sm mt-1">
            Here's what's happening with {currentOrg?.name || "your organization"} today.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
          ) : (
            <>
              <StatCard label="Total Clients"    value={stats?.totalClients || 0}  icon={Users}         color="primary" />
              <StatCard label="Active Clients"   value={stats?.activeClients || 0} icon={CheckSquare}   color="success" />
              <StatCard label="Pending Docs"     value={stats?.pendingDocs || 0}   icon={FileText}      color="info" />
              <StatCard label="Missing Docs"     value={stats?.missingDocs || 0}   icon={AlertTriangle} color="warning" />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Recent Clients */}
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-50">
              <h3 className="font-semibold text-neutral-900 text-sm">Recent Clients</h3>
              <Link href="/clients" className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="divide-y divide-neutral-50">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                    <div className="w-9 h-9 rounded-full bg-neutral-200 animate-skeleton-pulse" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 w-32 bg-neutral-200 rounded animate-skeleton-pulse" />
                      <div className="h-3 w-24 bg-neutral-200 rounded animate-skeleton-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentClients.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No clients yet"
                description="Add your first client to get started."
                action={
                  <Link href="/clients">
                    <Button size="sm" icon={<Plus className="w-4 h-4" />}>Add Client</Button>
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-neutral-50">
                {recentClients.map((client) => (
                  <Link
                    key={client.id}
                    href={`/clients/${client.id}`}
                    className="flex items-center gap-3 px-5 py-3.5 hover:bg-neutral-50 transition-colors"
                  >
                    <Avatar name={client.name} size="md" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-neutral-800 truncate">{client.name}</p>
                      <p className="text-xs text-neutral-400 truncate">{client.company || client.email}</p>
                    </div>
                    <Badge variant={client.isActive ? "green" : "gray"}>
                      {client.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {/* Quick Actions */}
          <Card className="p-5">
            <h3 className="font-semibold text-neutral-900 text-sm mb-4">Quick Actions</h3>
            <div className="space-y-2.5">
              {[
                { label: "Add New Client",       href: "/clients",   desc: "Onboard a new client",            icon: Users,         color: "text-primary-600 bg-primary-50" },
                { label: "Create Checklist",      href: "/clients",   desc: "Request monthly documents",       icon: CheckSquare,   color: "text-success-600 bg-success-50" },
                { label: "Review Documents",      href: "/documents", desc: "Approve or reject uploads",       icon: FileText,      color: "text-info-600 bg-info-50" },
                { label: "Send Reminder",         href: "/clients",   desc: "Nudge clients for missing docs",  icon: AlertTriangle, color: "text-warning-600 bg-warning-50" },
              ].map(({ label, href, desc, icon: Icon, color }) => (
                <Link
                  key={label}
                  href={href}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-neutral-50 transition-colors group"
                >
                  <div className={clsx("w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0", color)}>
                    <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-800">{label}</p>
                    <p className="text-xs text-neutral-400">{desc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-neutral-300 group-hover:text-neutral-500 transition-colors" />
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
