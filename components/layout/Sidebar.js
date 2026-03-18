"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import {
  LayoutDashboard, Users, FileText, Settings, Bell,
  BookOpen, LogOut, ChevronDown, Shield, ArrowLeftRight
} from "lucide-react";
import { useAuth } from "@/components/modules/auth/AuthContext";
import { Avatar } from "@/components/ui";

const NAV_ITEMS = [
  { label: "Dashboard",    href: "/dashboard",     icon: LayoutDashboard },
  { label: "Clients",      href: "/clients",       icon: Users },
  { label: "Transactions", href: "/transactions",  icon: ArrowLeftRight },
  { label: "Documents",    href: "/documents",     icon: FileText },
  { label: "Team",         href: "/team",          icon: BookOpen },
  { label: "Settings",     href: "/settings",      icon: Settings },
];

const SUPERADMIN_ITEMS = [
  { label: "Platform Overview", href: "/superadmin",        icon: Shield },
  { label: "Organizations",     href: "/superadmin/orgs",   icon: BookOpen },
  { label: "All Users",         href: "/superadmin/users",  icon: Users },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout, currentOrg } = useAuth();

  const isSuperAdmin = user?.role === "SUPERADMIN";
  const navItems = isSuperAdmin ? SUPERADMIN_ITEMS : NAV_ITEMS;

  return (
    <aside className="fixed top-0 left-0 h-full bg-white border-r border-neutral-100 flex flex-col z-30"
      style={{ width: "var(--sidebar-width, 260px)" }}>

      {/* Logo */}
      <div className="px-5 py-5 border-b border-neutral-100 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center flex-shrink-0">
            <BookOpen className="w-4.5 h-4.5 text-white" style={{ width: 18, height: 18 }} />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-neutral-900 text-sm leading-tight">BookkeepingOS</p>
            {isSuperAdmin ? (
              <span className="text-xs text-primary-600 font-medium">SuperAdmin</span>
            ) : currentOrg ? (
              <p className="text-xs text-neutral-400 truncate">{currentOrg.name}</p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-0.5">
        {navItems.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150",
                active
                  ? "bg-primary-50 text-primary-700"
                  : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
              )}
            >
              <Icon className="w-4.5 h-4.5 flex-shrink-0" style={{ width: 18, height: 18 }} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="px-3 py-3 border-t border-neutral-100 flex-shrink-0">
        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-neutral-50 transition-colors">
          <Avatar name={user?.name} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-neutral-800 truncate">{user?.name}</p>
            <p className="text-xs text-neutral-400 truncate">{user?.role}</p>
          </div>
          <button
            onClick={logout}
            className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 transition-colors"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

export function MainLayout({ children }) {
  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <main className="flex-1 overflow-y-auto" style={{ marginLeft: "var(--sidebar-width, 260px)" }}>
        {children}
      </main>
    </div>
  );
}
