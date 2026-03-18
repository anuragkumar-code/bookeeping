/**
 * Next.js Edge Middleware
 * Route protection + role-based redirects
 *
 * ⚠️  This file runs in the Edge Runtime — do NOT import:
 *     winston, bcryptjs, prisma, or any Node.js built-in.
 *     Use services/auth/edge.js (jose + Web Crypto only).
 */

import { NextResponse } from "next/server";
import { getSessionEdge } from "@/services/auth/edge";

const PUBLIC_PATHS    = ["/login", "/signup", "/invite"];
const DASHBOARD_PATHS = ["/dashboard", "/clients", "/team", "/documents", "/settings", "/transactions"];

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // ── Always pass through ──────────────────────────────────
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/uploads") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const session = await getSessionEdge(request);
  const isAuthed = !!session;
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  // ── Authenticated user hits a public page → redirect to home ──
  if (isAuthed && isPublic) {
    const role = session.role;
    const dest =
      role === "SUPERADMIN" ? "/superadmin" :
      role === "CLIENT"     ? "/portal"     : "/dashboard";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  // ── Unauthenticated user hits a protected page → login ──
  if (!isAuthed && !isPublic) {
    const url = new URL("/login", request.url);
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  if (!isAuthed) return NextResponse.next();

  const role = session.role;

  // ── SuperAdmin-only zone ──
  if (pathname.startsWith("/superadmin") && role !== "SUPERADMIN") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // ── Portal is for CLIENT role ──
  if (pathname.startsWith("/portal") && role !== "CLIENT" && role !== "SUPERADMIN") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // ── Dashboard/staff zone — not for CLIENT ──
  if (DASHBOARD_PATHS.some((p) => pathname.startsWith(p)) && role === "CLIENT") {
    return NextResponse.redirect(new URL("/portal", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/).*)"],
};
