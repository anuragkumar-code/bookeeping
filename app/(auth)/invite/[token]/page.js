"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { BookOpen, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

export default function InvitePage() {
  const { token } = useParams();
  const router    = useRouter();
  const [invite, setInvite]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [invErr,  setInvErr]  = useState("");
  const [form,    setForm]    = useState({ name: "", password: "" });
  const [showPw,  setShowPw]  = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [formErr, setFormErr] = useState("");

  useEffect(() => {
    fetch(`/api/invites/${token}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setInvite(d.data);
        else setInvErr(d.error || "Invalid invite");
      })
      .catch(() => setInvErr("Failed to load invite"))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleAccept(e) {
    e.preventDefault();
    if (!form.name.trim()) { setFormErr("Name is required"); return; }
    if (form.password.length < 8) { setFormErr("Password must be at least 8 characters"); return; }

    setSaving(true);
    setFormErr("");
    try {
      const res = await fetch(`/api/invites/${token}`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to accept invite");
      router.push("/dashboard");
    } catch (err) {
      setFormErr(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <Loader2 className="w-6 h-6 animate-spin text-primary-600" />
      </div>
    );
  }

  if (invErr) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 p-4">
        <div className="max-w-sm w-full text-center">
          <AlertCircle className="w-12 h-12 text-danger-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-neutral-900 mb-2">Invalid Invite</h1>
          <p className="text-neutral-500 text-sm">{invErr}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8 justify-center">
          <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-neutral-900 text-lg">BookkeepingOS</span>
        </div>

        <div className="bg-white rounded-2xl shadow-card border border-neutral-100 p-8">
          {/* Invite info */}
          <div className="flex items-center gap-3 p-4 rounded-xl bg-primary-50 border border-primary-100 mb-6">
            <CheckCircle2 className="w-5 h-5 text-primary-600 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-primary-900">
                Joining {invite.organization.name}
              </p>
              <p className="text-xs text-primary-700 mt-0.5">
                As <strong>{invite.role}</strong> · Invited by {invite.invitedBy.name}
              </p>
            </div>
          </div>

          <h1 className="text-xl font-bold text-neutral-900 mb-1">Set up your account</h1>
          <p className="text-sm text-neutral-500 mb-6">
            You're joining with <strong>{invite.email}</strong>
          </p>

          <form onSubmit={handleAccept} className="space-y-4">
            {formErr && (
              <div className="rounded-lg bg-danger-50 border border-danger-200 px-4 py-3 text-sm text-danger-700">
                {formErr}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Your Name</label>
              <input
                type="text"
                placeholder="Jane Smith"
                required
                className="block w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Create Password</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  placeholder="Minimum 8 characters"
                  required
                  className="block w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 pr-10 text-sm placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary-600 text-white font-medium py-2.5 text-sm hover:bg-primary-700 transition-colors disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? "Setting up…" : "Accept & Join"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
