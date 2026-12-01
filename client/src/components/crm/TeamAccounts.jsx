import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserPlus, Shield, User as UserIcon, KeyRound } from "lucide-react";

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

  useEffect(() => {
    load();
  }, []);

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
      // best-effort audit log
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
      toast({ title: "Reset link sent", description: `Password reset emailed to ${user.email}` });
      logActivity("Password reset sent", "Emailed a password reset link.", user.email);
    } catch (e) {
      toast({ title: "Could not send reset link", description: e?.message, variant: "destructive" });
    } finally {
      setResettingId(null);
    }
  };

  return (
    <section className="rounded-xl border border-black/[0.08] bg-white p-5">
      <div className="flex items-center gap-2">
        <UserPlus size={16} strokeWidth={1.5} className="text-[#737373]" aria-hidden="true" />
        <h3 className="font-medium text-[#171717] text-base">Staff accounts</h3>
      </div>
      <p className="text-xs text-[#737373] mt-1">
        Create login access for your team. Invited users set their own password by email.
      </p>

      <div className="mt-4 flex flex-col sm:flex-row sm:items-end gap-2">
        <div className="flex-1 min-w-0">
          <Label className="text-xs font-medium text-[#737373] mb-1.5 block">
            Email address
          </Label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                invite();
              }
            }}
            placeholder="name@company.com"
            className="h-9"
          />
        </div>
        <div className="sm:w-40">
          <Label className="text-xs font-medium text-[#737373] mb-1.5 block">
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
        <Button onClick={invite} disabled={!email.trim() || sending} className="gap-2 h-9 shrink-0">
          <UserPlus size={15} strokeWidth={1.5} /> {sending ? "Sending" : "Create login"}
        </Button>
      </div>

      <div className="mt-4 pt-4 border-t border-black/[0.08]">
        <div className="text-xs font-medium text-[#737373] mb-2">
          Registered accounts
        </div>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : users.length === 0 ? (
          <p className="text-xs text-[#737373]">No accounts yet</p>
        ) : (
          <ul className="space-y-2">
            {users.map((u) => {
              const admin = u.role === "admin";
              return (
                <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/[0.08] px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[#171717] truncate">{u.full_name || u.email}</div>
                    {u.full_name && <div className="text-xs font-mono text-[#737373] truncate">{u.email}</div>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md border border-black/[0.06] ${
                        admin ? "bg-primary/10 text-primary" : "bg-[#F4F4F5] text-[#525252]"
                      }`}
                    >
                      {admin ? <Shield size={12} strokeWidth={1.5} /> : <UserIcon size={12} strokeWidth={1.5} />}
                      {admin ? "Admin" : "Staff"}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 h-7 text-xs"
                      disabled={resettingId === u.id}
                      onClick={() => sendReset(u)}
                    >
                      <KeyRound size={12} strokeWidth={1.5} className="text-[#737373]" />
                      {resettingId === u.id ? "Sending" : "Reset password"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-xs text-[#737373] mt-3">
          Login emails are tied to each account and cannot be edited here
        </p>
      </div>
    </section>
  );
}
