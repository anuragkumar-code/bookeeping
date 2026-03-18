"use client";

import { useState, useEffect } from "react";
import { Bell, Search, ChevronRight } from "lucide-react";
import { clsx } from "clsx";
import { useAuth } from "@/components/modules/auth/AuthContext";
import { Avatar, Badge } from "@/components/ui";

export function TopBar({ title, breadcrumbs = [], actions }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetch("/api/notifications?unread=true&limit=1")
      .then((r) => r.json())
      .then((d) => setUnreadCount(d?.data?.unreadCount || 0))
      .catch(() => {});
  }, []);

  return (
    <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-neutral-100"
      style={{ height: "var(--topbar-height, 60px)" }}>
      <div className="h-full flex items-center justify-between px-6">
        {/* Left: breadcrumbs + title */}
        <div className="flex items-center gap-2 min-w-0">
          {breadcrumbs.length > 0 ? (
            <nav className="flex items-center gap-1.5 text-sm">
              {breadcrumbs.map((crumb, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  {i > 0 && <ChevronRight className="w-3.5 h-3.5 text-neutral-300" />}
                  {crumb.href ? (
                    <a href={crumb.href} className="text-neutral-500 hover:text-neutral-800 transition-colors">
                      {crumb.label}
                    </a>
                  ) : (
                    <span className="font-semibold text-neutral-900">{crumb.label}</span>
                  )}
                </span>
              ))}
            </nav>
          ) : (
            <h1 className="text-base font-semibold text-neutral-900 truncate">{title}</h1>
          )}
        </div>

        {/* Right: actions + notifications + avatar */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {actions}

          {/* Notifications bell */}
          <button className="relative p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 transition-colors">
            <Bell className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-danger-500" />
            )}
          </button>

          <Avatar name={user?.name} size="sm" />
        </div>
      </div>
    </header>
  );
}
