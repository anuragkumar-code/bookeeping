"use client";

import { useState, useEffect, useCallback, useRef } from "react";

/**
 * Generic data fetcher hook with loading/error state
 */
export function useFetch(url, deps = []) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const refetch = useCallback(async () => {
    if (!url) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Request failed");
      setData(json.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [url, ...deps]); // eslint-disable-line

  useEffect(() => { refetch(); }, [refetch]);

  return { data, loading, error, refetch };
}

/**
 * Hook for paginated lists
 */
export function usePaginatedList(buildUrl, deps = []) {
  const [items,      setItems]      = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page,       setPage]       = useState(1);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);
  const [search,     setSearch]     = useState("");

  const load = useCallback(async (pageNum = 1) => {
    const url = buildUrl(pageNum, search);
    if (!url) { setLoading(false); return; }
    setLoading(true);
    try {
      const res  = await fetch(url);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load");
      const d = json.data;
      if (pageNum === 1) {
        setItems(d.items || []);
      } else {
        setItems((prev) => [...prev, ...(d.items || [])]);
      }
      setPagination(d.pagination);
      setPage(pageNum);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, ...deps]); // eslint-disable-line

  useEffect(() => {
    const t = setTimeout(() => load(1), search ? 300 : 0);
    return () => clearTimeout(t);
  }, [load]);

  const loadMore = useCallback(() => {
    if (pagination?.hasNext && !loading) load(page + 1);
  }, [pagination, loading, page, load]);

  return {
    items, pagination, loading, error, search,
    setSearch, loadMore, refetch: () => load(1),
    hasMore: !!pagination?.hasNext,
  };
}

/**
 * Clients hook
 */
export function useClients(orgId) {
  return usePaginatedList(
    (page, search) =>
      orgId
        ? `/api/organizations/${orgId}/clients?page=${page}&limit=20${search ? `&search=${encodeURIComponent(search)}` : ""}`
        : null,
    [orgId]
  );
}

/**
 * Checklists hook for a client
 */
export function useChecklists(orgId, clientId) {
  return usePaginatedList(
    (page) =>
      orgId && clientId
        ? `/api/organizations/${orgId}/clients/${clientId}/checklists?page=${page}&limit=10`
        : null,
    [orgId, clientId]
  );
}

/**
 * Documents hook
 */
export function useDocuments(orgId, clientId) {
  return usePaginatedList(
    (page, search) => {
      if (!orgId) return null;
      const base = clientId
        ? `/api/organizations/${orgId}/clients/${clientId}/documents`
        : `/api/organizations/${orgId}/documents`;
      return `${base}?page=${page}&limit=20`;
    },
    [orgId, clientId]
  );
}

/**
 * Notifications hook with polling
 */
export function useNotifications(pollInterval = 30000) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount,   setUnreadCount]   = useState(0);
  const [loading,       setLoading]       = useState(true);
  const intervalRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res  = await fetch("/api/notifications?limit=20");
      const json = await res.json();
      if (res.ok) {
        setNotifications(json.data?.notifications || []);
        setUnreadCount(json.data?.unreadCount || 0);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    if (pollInterval > 0) {
      intervalRef.current = setInterval(load, pollInterval);
    }
    return () => clearInterval(intervalRef.current);
  }, [load, pollInterval]);

  const markAllRead = useCallback(async () => {
    await fetch("/api/notifications", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ action: "read-all" }),
    });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }, []);

  return { notifications, unreadCount, loading, refetch: load, markAllRead };
}

/**
 * Single resource hook
 */
export function useClient(orgId, clientId) {
  return useFetch(
    orgId && clientId
      ? `/api/organizations/${orgId}/clients/${clientId}`
      : null,
    [orgId, clientId]
  );
}

/**
 * Document types hook (cached)
 */
let docTypesCache = null;

export function useDocumentTypes() {
  const [types,   setTypes]   = useState(docTypesCache || []);
  const [loading, setLoading] = useState(!docTypesCache);

  useEffect(() => {
    if (docTypesCache) return;
    fetch("/api/document-types")
      .then((r) => r.json())
      .then((d) => {
        docTypesCache = d.data || [];
        setTypes(docTypesCache);
      })
      .finally(() => setLoading(false));
  }, []);

  return { types, loading };
}
