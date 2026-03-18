"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/components/modules/auth/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await login(form.email, form.password);
      const role = data.user.role;
      if (role === "SUPERADMIN") router.push("/superadmin");
      else if (role === "CLIENT") router.push("/portal");
      else router.push("/dashboard");
    } catch (err) {
      setError(err.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary-950 flex-col justify-between p-12">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary-500 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <span className="text-white font-bold text-lg">BookkeepingOS</span>
        </div>

        <div>
          <blockquote className="text-white/80 text-lg leading-relaxed mb-8">
            "The complete operating system for modern bookkeeping agencies. Manage clients, request documents, and keep everything organized in one place."
          </blockquote>
          <div className="flex gap-4">
            {[
              { num: "500+", label: "Agencies" },
              { num: "12k+", label: "Clients" },
              { num: "98%",  label: "Satisfaction" },
            ].map(({ num, label }) => (
              <div key={label}>
                <p className="text-white font-bold text-xl">{num}</p>
                <p className="text-white/50 text-sm">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-white/30 text-sm">© {new Date().getFullYear()} BookkeepingOS</p>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-neutral-50">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-neutral-900">BookkeepingOS</span>
          </div>

          <h1 className="text-2xl font-bold text-neutral-900 mb-1">Welcome back</h1>
          <p className="text-neutral-500 text-sm mb-8">Sign in to your account to continue.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg bg-danger-50 border border-danger-200 px-4 py-3 text-sm text-danger-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Email</label>
              <input
                type="email"
                autoComplete="email"
                required
                className="block w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="you@company.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-neutral-700">Password</label>
                <a href="#" className="text-xs text-primary-600 hover:text-primary-700">Forgot password?</a>
              </div>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  className="block w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 pr-10 text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary-600 text-white font-medium py-2.5 text-sm hover:bg-primary-700 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>

          <p className="text-center text-sm text-neutral-500 mt-6">
            Don't have an account?{" "}
            <Link href="/signup" className="text-primary-600 hover:text-primary-700 font-medium">
              Create one free
            </Link>
          </p>

          {/* Demo credentials hint */}
          <div className="mt-8 rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2.5">Demo Credentials</p>
            <div className="space-y-1.5 text-xs text-neutral-600">
              {[
                { role: "SuperAdmin", email: "superadmin@bookkeepingos.com", pw: "SuperAdmin@123" },
                { role: "Owner",      email: "owner@demobookkeeping.com",     pw: "Owner@123" },
                { role: "Admin",      email: "admin@demobookkeeping.com",     pw: "Admin@123" },
                { role: "Employee",   email: "carol@demobookkeeping.com",     pw: "Employee@123" },
                { role: "Client",     email: "john@acmecorp.com",             pw: "Client@123" },
              ].map(({ role, email, pw }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setForm({ email, password: pw })}
                  className="w-full text-left flex items-center justify-between hover:bg-neutral-50 rounded px-2 py-1 transition-colors"
                >
                  <span className="font-medium text-neutral-700">{role}</span>
                  <span className="text-neutral-400 truncate ml-2">{email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
