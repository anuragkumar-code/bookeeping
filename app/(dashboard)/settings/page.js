"use client";

import { useState, useEffect } from "react";
import { Settings, Save, Building2, Bell, Shield } from "lucide-react";
import { useAuth } from "@/components/modules/auth/AuthContext";
import { TopBar } from "@/components/layout/TopBar";
import { Card, Button, Input, Skeleton } from "@/components/ui";
import toast from "react-hot-toast";

export default function SettingsPage() {
  const { currentOrg, user } = useAuth();
  const [org, setOrg]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]  = useState(false);
  const [form, setForm]      = useState({ name: "", website: "", phone: "", address: "" });
  const [activeTab, setActiveTab] = useState("general");

  useEffect(() => {
    if (!currentOrg) return;
    fetch(`/api/organizations/${currentOrg.id}`)
      .then((r) => r.json())
      .then((d) => {
        const o = d.data;
        setOrg(o);
        setForm({
          name:    o.name    || "",
          website: o.website || "",
          phone:   o.phone   || "",
          address: o.address || "",
        });
      })
      .finally(() => setLoading(false));
  }, [currentOrg]);

  async function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error("Organization name is required"); return; }
    setSaving(true);
    try {
      const res = await fetch(`/api/organizations/${currentOrg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Failed to save");
      toast.success("Settings saved successfully");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  const canEdit = ["SUPERADMIN", "OWNER", "ADMIN"].includes(user?.role) ||
    ["OWNER", "ADMIN"].includes(currentOrg?.role);

  const tabs = [
    { id: "general",       label: "General",       icon: Building2 },
    { id: "notifications", label: "Notifications",  icon: Bell },
    { id: "security",      label: "Security",       icon: Shield },
  ];

  return (
    <>
      <TopBar title="Settings" />
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Settings</h1>
          <p className="text-neutral-500 text-sm mt-1">Manage your organization preferences.</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-neutral-100 -mb-2">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                activeTab === id
                  ? "border-primary-600 text-primary-700"
                  : "border-transparent text-neutral-500 hover:text-neutral-700"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* General Tab */}
        {activeTab === "general" && (
          <Card className="p-6">
            <h2 className="font-semibold text-neutral-900 mb-5">Organization Details</h2>
            {loading ? (
              <div className="space-y-4">
                {[0,1,2,3].map(i => <Skeleton key={i} className="h-10 rounded-lg" />)}
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-4">
                <Input
                  label="Organization Name *"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  disabled={!canEdit}
                  placeholder="Your Firm Name"
                />
                <Input
                  label="Website"
                  type="url"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  disabled={!canEdit}
                  placeholder="https://yourfirm.com"
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Phone"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    disabled={!canEdit}
                    placeholder="+1 (555) 000-0000"
                  />
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1.5">Organization Slug</label>
                    <input
                      className="block w-full rounded-lg border border-neutral-100 bg-neutral-50 px-3 py-2 text-sm text-neutral-500"
                      value={currentOrg?.slug || ""}
                      disabled
                      readOnly
                    />
                    <p className="mt-1 text-xs text-neutral-400">Slug cannot be changed after creation</p>
                  </div>
                </div>
                <Input
                  label="Address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  disabled={!canEdit}
                  placeholder="123 Main Street, City, State"
                />
                {canEdit && (
                  <div className="flex justify-end pt-2">
                    <Button loading={saving} type="submit" icon={<Save className="w-4 h-4" />}>
                      Save Changes
                    </Button>
                  </div>
                )}
              </form>
            )}
          </Card>
        )}

        {activeTab === "notifications" && (
          <Card className="p-6">
            <h2 className="font-semibold text-neutral-900 mb-5">Notification Preferences</h2>
            <div className="space-y-4">
              {[
                { label: "Email reminders for missing documents", key: "emailReminders", default: true },
                { label: "Notify on document upload",             key: "uploadNotify",   default: true },
                { label: "Weekly summary email",                  key: "weeklySummary",  default: false },
                { label: "Client activity alerts",                key: "clientAlerts",   default: true },
              ].map(({ label, key, default: def }) => (
                <label key={key} className="flex items-center justify-between py-3 border-b border-neutral-50 last:border-0 cursor-pointer">
                  <span className="text-sm text-neutral-700">{label}</span>
                  <div className="relative">
                    <input type="checkbox" defaultChecked={def} className="sr-only peer" />
                    <div className="w-9 h-5 bg-neutral-200 rounded-full peer-checked:bg-primary-600 transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:after:translate-x-4" />
                  </div>
                </label>
              ))}
            </div>
            <div className="flex justify-end mt-5">
              <Button icon={<Save className="w-4 h-4" />}>Save Preferences</Button>
            </div>
          </Card>
        )}

        {activeTab === "security" && (
          <Card className="p-6">
            <h2 className="font-semibold text-neutral-900 mb-5">Security</h2>
            <div className="space-y-4">
              <div className="rounded-xl bg-neutral-50 border border-neutral-100 p-4">
                <h3 className="text-sm font-semibold text-neutral-800 mb-1">Session Management</h3>
                <p className="text-xs text-neutral-500 mb-3">Sessions expire after 7 days of inactivity.</p>
                <Button variant="secondary" size="sm">Revoke All Sessions</Button>
              </div>
              <div className="rounded-xl bg-neutral-50 border border-neutral-100 p-4">
                <h3 className="text-sm font-semibold text-neutral-800 mb-1">Two-Factor Authentication</h3>
                <p className="text-xs text-neutral-500 mb-3">Add an extra layer of security to your account.</p>
                <Button variant="secondary" size="sm">Set Up 2FA</Button>
              </div>
              <div className="rounded-xl bg-danger-50 border border-danger-100 p-4">
                <h3 className="text-sm font-semibold text-danger-800 mb-1">Danger Zone</h3>
                <p className="text-xs text-danger-600 mb-3">Permanently delete this organization and all its data.</p>
                <Button variant="danger" size="sm">Delete Organization</Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </>
  );
}
