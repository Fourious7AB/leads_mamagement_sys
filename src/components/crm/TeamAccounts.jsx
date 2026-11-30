import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserPlus, Shield, User as UserIcon, KeyRound } from "lucide-react";

// Admin-only: invite logins, review access, and send password resets.
export default function TeamAccounts() {
  const { toast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("user");
  const [sending, setSending] = useState(false);
  const [resettingId, setResettingId] = useState(null);

  const load = async () => {
    try {
      setUsers(await base44.entities.User.list());
    } catch (e) {
      toast({ title: "Could not load accounts", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const logActivity = async (action, detail, target) => {
    try {
      const me = await base44.auth.me();
      await base44.entities.AccountActivity.create({
        action,
        detail,
        target,
        actor: me?.email,
        actor_role: me?.role,
      });
    } catch (e) {
      // The main action already succeeded — the audit trail is best-effort.
    }
  };

  const invite = async () => {
    const value = email.trim();
    if (!value) return;
    setSending(true);
    try {
      await base44.users.inviteUser(value, role);
      setEmail("");
      toast({ title: "Login invitation sent", description: value });
      logActivity("Login invitation sent", `Invited as ${role === "admin" ? "Admin" : "Staff"}.`, value);
      load();
    } catch (e) {
      toast({ title: "Could not send invitation", description: e?.message, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const sendReset = async (user) => {
    setResettingId(user.id);
    try {
      await base44.auth.resetPasswordRequest(user.email);
      toast({ title: "Reset link sent", description: `A password reset link was emailed to ${user.email}.` });
      logActivity("Password reset sent", "Emailed a password reset link.", user.email);
    } catch (e) {
      toast({ title: "Could not send reset link", description: e?.message, variant: "destructive" });
    } finally {
      setResettingId(null);
    }
  };

  return (
    <section className="rounded-md border border-[#E2E8F0] bg-white p-4 md:p-5">
      <div className="flex items-center gap-2">
        <UserPlus size={16} className="text-primary" />
        <h3 className="font-heading font-bold text-[#0F172A] text-sm">Staff Account Management</h3>
      </div>
      <p className="text-xs text-[#64748B] mt-1">
        Create login access for your team. They receive an email invitation and set their own password.
      </p>

      <div className="mt-3 flex flex-col sm:flex-row sm:items-end gap-2">
        <div className="flex-1 min-w-0">
          <Label className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block">
            Email address
          </Label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); invite(); } }}
            placeholder="name@company.com"
            className="h-9"
          />
        </div>
        <div className="sm:w-40">
          <Label className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block">
            Access level
          </Label>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="user">Staff</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={invite} disabled={!email.trim() || sending} className="bg-primary hover:bg-primary/90 gap-1.5 h-9 shrink-0">
          <UserPlus size={15} /> {sending ? "Sending..." : "Create login"}
        </Button>
      </div>

      <div className="mt-4 pt-3 border-t border-[#E2E8F0]">
        <div className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-2">
          Registered accounts
        </div>
        {loading ? (
          <p className="text-xs text-[#94A3B8]">Loading accounts...</p>
        ) : users.length === 0 ? (
          <p className="text-xs text-[#94A3B8]">No accounts yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {users.map((u) => {
              const admin = u.role === "admin";
              return (
                <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E2E8F0] px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[#0F172A] truncate">{u.full_name || u.email}</div>
                    {u.full_name && <div className="text-xs text-[#64748B] truncate">{u.email}</div>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[0.7rem] font-semibold px-2 py-0.5 rounded-full ${
                        admin ? "bg-primary/10 text-primary" : "bg-[#F1F5F9] text-[#64748B]"
                      }`}
                    >
                      {admin ? <Shield size={11} /> : <UserIcon size={11} />}
                      {admin ? "Admin" : "Staff"}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 h-7 text-xs"
                      disabled={resettingId === u.id}
                      onClick={() => sendReset(u)}
                    >
                      <KeyRound size={12} /> {resettingId === u.id ? "Sending..." : "Reset password"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-[0.7rem] text-[#94A3B8] mt-2.5">
          Login emails are tied to each person's account and can't be changed from the app.
        </p>
      </div>
    </section>
  );
}