import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KeyRound, Eye, EyeOff, CheckCircle2, AlertCircle } from "lucide-react";

const MIN_LENGTH = 8;
const BLANK = { current: "", next: "", confirm: "" };

function PasswordField({ id, label, value, onChange, visible, onToggle, placeholder }) {
  return (
    <div>
      <Label htmlFor={id} className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="new-password"
          className="h-9 pr-10"
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded text-[#94A3B8] hover:text-[#0F172A]"
        >
          {visible ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
    </div>
  );
}

// Self-service password change — used by admins and staff alike.
export default function ChangePasswordCard() {
  const { toast } = useToast();
  const [form, setForm] = useState(BLANK);
  const [show, setShow] = useState({ current: false, next: false, confirm: false });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setDone(false);

    if (!form.current) return setError("Enter your current password.");
    if (form.next.length < MIN_LENGTH) return setError(`New password must be at least ${MIN_LENGTH} characters.`);
    if (form.next !== form.confirm) return setError("New passwords do not match.");
    if (form.next === form.current) return setError("New password must be different from your current password.");

    setSaving(true);
    try {
      const user = await base44.auth.me();
      await base44.auth.changePassword({
        userId: user.id,
        currentPassword: form.current,
        newPassword: form.next,
      });
      setForm(BLANK);
      setDone(true);
      toast({ title: "Password changed", description: "Your new password is active now." });
      try {
        await base44.entities.AccountActivity.create({
          action: "Password changed",
          actor: user.email,
          actor_role: user.role,
          target: user.email,
          detail: "Changed their own login password.",
        });
      } catch (auditError) {
        // The password change already succeeded — the audit trail is best-effort.
      }
    } catch (err) {
      setError(err?.message || "Could not change your password. Check your current password and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-md border border-[#E2E8F0] bg-white p-4 md:p-5">
      <div className="flex items-center gap-2">
        <KeyRound size={16} className="text-primary" />
        <h3 className="font-heading font-bold text-[#0F172A] text-sm">Change Password</h3>
      </div>
      <p className="text-xs text-[#64748B] mt-1">
        Update your login password. Use at least {MIN_LENGTH} characters.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <PasswordField
            id="current-password"
            label="Current password"
            value={form.current}
            onChange={(v) => set("current", v)}
            visible={show.current}
            onToggle={() => setShow((s) => ({ ...s, current: !s.current }))}
            placeholder="Your current password"
          />
        </div>
        <PasswordField
          id="new-password"
          label="New password"
          value={form.next}
          onChange={(v) => set("next", v)}
          visible={show.next}
          onToggle={() => setShow((s) => ({ ...s, next: !s.next }))}
          placeholder={`At least ${MIN_LENGTH} characters`}
        />
        <PasswordField
          id="confirm-password"
          label="Confirm new password"
          value={form.confirm}
          onChange={(v) => set("confirm", v)}
          visible={show.confirm}
          onToggle={() => setShow((s) => ({ ...s, confirm: !s.confirm }))}
          placeholder="Repeat new password"
        />
      </div>

      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {done && (
        <div className="mt-3 flex items-start gap-2 rounded-md bg-primary/10 px-3 py-2 text-xs text-primary">
          <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
          <span>Your password was updated successfully.</span>
        </div>
      )}

      <Button type="submit" disabled={saving} className="mt-4 w-full sm:w-auto bg-primary hover:bg-primary/90">
        {saving ? "Updating..." : "Update password"}
      </Button>
    </form>
  );
}