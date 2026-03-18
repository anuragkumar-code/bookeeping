"use client";

import { useState, useEffect } from "react";
import { Plus, Mail, Users, Shield, UserCheck, User } from "lucide-react";
import { useAuth } from "@/components/modules/auth/AuthContext";
import { TopBar } from "@/components/layout/TopBar";
import { Card, Button, Badge, Avatar, EmptyState, SkeletonRow } from "@/components/ui";
import { Sheet, SheetSection } from "@/components/ui/Sheet";
import { Input, Select } from "@/components/ui";
import toast from "react-hot-toast";

const ROLE_CONFIG = {
  OWNER:    { label: "Owner",    variant: "purple", icon: Shield },
  ADMIN:    { label: "Admin",    variant: "blue",   icon: UserCheck },
  EMPLOYEE: { label: "Employee", variant: "gray",   icon: User },
};

export default function TeamPage() {
  const { currentOrg, user } = useAuth();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [form, setForm] = useState({ email: "", role: "EMPLOYEE", name: "" });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!currentOrg) return;
    fetch(`/api/organizations/${currentOrg.id}/team`)
      .then((r) => r.json())
      .then((d) => setMembers(d.data || []))
      .finally(() => setLoading(false));
  }, [currentOrg]);

  async function handleInvite(e) {
    e.preventDefault();
    const errs = {};
    if (!form.email) errs.email = "Email required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Invalid email";
    if (!form.role) errs.role = "Role required";
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setInviting(true);
    try {
      const res = await fetch(`/api/organizations/${currentOrg.id}/team`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send invite");
      toast.success(`Invitation sent to ${form.email}`);
      setShowInvite(false);
      setForm({ email: "", role: "EMPLOYEE", name: "" });
      setErrors({});
    } catch (err) {
      toast.error(err.message);
    } finally {
      setInviting(false);
    }
  }

  const canInvite = user?.role === "SUPERADMIN" || ["OWNER", "ADMIN"].includes(
    currentOrg ? (members.find((m) => m.userId === user?.id)?.role || "") : ""
  );

  return (
    <>
      <TopBar
        title="Team"
        actions={
          canInvite && (
            <Button icon={<Plus className="w-4 h-4" />} size="sm" onClick={() => setShowInvite(true)}>
              Invite Member
            </Button>
          )
        }
      />

      <div className="p-6 max-w-4xl mx-auto space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Team Members</h1>
          <p className="text-neutral-500 text-sm mt-1">
            Manage your organization's team members and their roles.
          </p>
        </div>

        <Card className="overflow-hidden">
          {loading ? (
            <div className="divide-y divide-neutral-50">
              {[0,1,2,3].map(i => <SkeletonRow key={i} />)}
            </div>
          ) : members.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No team members"
              description="Invite your first team member to get started."
              action={<Button icon={<Plus className="w-4 h-4" />} onClick={() => setShowInvite(true)}>Invite Member</Button>}
            />
          ) : (
            <div className="divide-y divide-neutral-50">
              {members.map((member) => {
                const roleConf = ROLE_CONFIG[member.role] || ROLE_CONFIG.EMPLOYEE;
                const RoleIcon = roleConf.icon;
                const isMe = member.userId === user?.id;

                return (
                  <div key={member.id} className="flex items-center gap-4 px-5 py-4 hover:bg-neutral-50 transition-colors">
                    <Avatar name={member.user.name} src={member.user.avatarUrl} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-neutral-800 truncate">{member.user.name}</p>
                        {isMe && <Badge variant="gray" className="text-xs">You</Badge>}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Mail className="w-3 h-3 text-neutral-400" />
                        <p className="text-xs text-neutral-500 truncate">{member.user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {member.user.lastLoginAt && (
                        <span className="text-xs text-neutral-400 hidden sm:block">
                          Last login {new Date(member.user.lastLoginAt).toLocaleDateString()}
                        </span>
                      )}
                      <Badge variant={roleConf.variant}>
                        <RoleIcon className="w-3 h-3" />
                        {roleConf.label}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Invite Sheet */}
      <Sheet
        open={showInvite}
        onClose={() => { setShowInvite(false); setErrors({}); }}
        title="Invite Team Member"
        description="Send an invitation email to add a new team member."
        width="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setShowInvite(false)}>Cancel</Button>
            <Button loading={inviting} onClick={handleInvite} icon={<Mail className="w-4 h-4" />}>
              Send Invite
            </Button>
          </div>
        }
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <SheetSection title="Member Details">
            <div className="space-y-4">
              <Input
                label="Name (optional)"
                placeholder="Their full name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <Input
                label="Email Address *"
                type="email"
                placeholder="colleague@company.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                error={errors.email}
              />
              <Select
                label="Role *"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                error={errors.role}
              >
                <option value="EMPLOYEE">Employee — Assigned clients only</option>
                <option value="ADMIN">Admin — Manage team & clients</option>
              </Select>
            </div>
          </SheetSection>

          <div className="rounded-xl bg-neutral-50 border border-neutral-100 p-4">
            <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Role Permissions</h4>
            <div className="space-y-1.5 text-xs text-neutral-600">
              {form.role === "ADMIN" ? (
                <>
                  <p>✓ Invite and manage team members</p>
                  <p>✓ Create and manage all clients</p>
                  <p>✓ Create checklists and request documents</p>
                  <p>✓ Approve and reject uploaded documents</p>
                </>
              ) : (
                <>
                  <p>✓ View and manage assigned clients</p>
                  <p>✓ Upload documents on behalf of clients</p>
                  <p>✓ View checklists and document requests</p>
                  <p>✗ Cannot invite team members</p>
                </>
              )}
            </div>
          </div>
        </form>
      </Sheet>
    </>
  );
}
