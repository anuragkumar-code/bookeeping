"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, Eye, EyeOff, Loader2, CheckCircle2 } from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", organizationName: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  const pwChecks = [
    { label: "At least 8 characters", ok: form.password.length >= 8 },
    { label: "One uppercase letter",  ok: /[A-Z]/.test(form.password) },
    { label: "One number",            ok: /[0-9]/.test(form.password) },
  ];

  function validate() {
    const e = {};
    if (!form.name.trim())  e.name  = "Name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Invalid email";
    if (!pwChecks.every((c) => c.ok)) e.password = "Password does not meet requirements";
    if (!form.organizationName.trim()) e.organizationName = "Organization name is required";
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Signup failed");
      router.push("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const Field = ({ id, label, type = "text", placeholder, value, onChange, error, children }) => (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-neutral-700 mb-1.5">{label}</label>
      {children || (
        <input
          id={id}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          className={`block w-full rounded-lg border px-3 py-2 text-sm bg-white placeholder-neutral-400 focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
            error ? "border-danger-400 focus:ring-danger-500" : "border-neutral-200 focus:ring-primary-500"
          }`}
        />
      )}
      {error && <p className="mt-1 text-xs text-danger-600">{error}</p>}
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-neutral-50">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-neutral-900 text-lg">BookkeepingOS</span>
        </div>

        <div className="bg-white rounded-2xl shadow-card border border-neutral-100 p-8">
          <h1 className="text-xl font-bold text-neutral-900 mb-1">Create your account</h1>
          <p className="text-neutral-500 text-sm mb-6">Set up your firm's workspace in minutes.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg bg-danger-50 border border-danger-200 px-4 py-3 text-sm text-danger-700">
                {error}
              </div>
            )}

            <Field id="name" label="Your Name" placeholder="Jane Smith"
              value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              error={errors.name} />

            <Field id="org" label="Organization Name" placeholder="Acme Bookkeeping LLC"
              value={form.organizationName}
              onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
              error={errors.organizationName} />

            <Field id="email" label="Email Address" type="email" placeholder="you@company.com"
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={errors.email} />

            <Field id="password" label="Password" error={errors.password}>
              <div className="relative">
                <input
                  id="password"
                  type={showPw ? "text" : "password"}
                  placeholder="Create a strong password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={`block w-full rounded-lg border px-3 py-2 pr-10 text-sm bg-white placeholder-neutral-400 focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
                    errors.password ? "border-danger-400 focus:ring-danger-500" : "border-neutral-200 focus:ring-primary-500"
                  }`}
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {form.password && (
                <div className="mt-2 space-y-1">
                  {pwChecks.map(({ label, ok }) => (
                    <div key={label} className={`flex items-center gap-1.5 text-xs ${ok ? "text-success-600" : "text-neutral-400"}`}>
                      <CheckCircle2 className={`w-3.5 h-3.5 ${ok ? "text-success-500" : "text-neutral-300"}`} />
                      {label}
                    </div>
                  ))}
                </div>
              )}
            </Field>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary-600 text-white font-medium py-2.5 text-sm hover:bg-primary-700 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? "Creating account…" : "Create Account"}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-neutral-500 mt-5">
          Already have an account?{" "}
          <Link href="/login" className="text-primary-600 hover:text-primary-700 font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
