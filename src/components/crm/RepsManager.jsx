import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, Pencil, Check, X } from "lucide-react";
import { initials } from "@/lib/crmConstants";

const empty = { name: "", email: "", phone: "", role: "Sales Rep" };

export default function RepsManager({ open, onClose, reps = [], onAddRep, onUpdateRep, onDeleteRep }) {
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [draft, setDraft] = useState({});

  const add = async () => {
    if (!form.name.trim()) return;
    await onAddRep({ ...form, name: form.name.trim() });
    setForm(empty);
  };

  const saveEdit = async () => {
    await onUpdateRep(editId, draft);
    setEditId(null);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="font-heading">Sales Team</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-[#64748B] -mt-2">Add your salespeople so you can assign leads to them.</p>

        <div className="rounded-md border border-[#E2E8F0] p-3 bg-[#F8FAFC] space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Full name *" className="h-9" />
            <Input value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} placeholder="Role" className="h-9" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="Email" className="h-9" />
            <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="Phone" className="h-9" />
          </div>
          <Button onClick={add} disabled={!form.name.trim()} className="w-full bg-primary hover:bg-primary/90 gap-1.5">
            <Plus size={15} /> Add Salesperson
          </Button>
        </div>

        <div className="space-y-2 max-h-[320px] overflow-y-auto scrollbar-thin pr-1">
          {reps.length === 0 && (
            <div className="text-center text-sm text-[#94A3B8] py-8">No salespeople yet — add your first above.</div>
          )}
          {reps.map((r) => (
            <div key={r.id} className="border border-[#E2E8F0] rounded-md p-3">
              {editId === r.id ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Input value={draft.name || ""} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} className="h-9" placeholder="Name" />
                    <Input value={draft.role || ""} onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value }))} className="h-9" placeholder="Role" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Input value={draft.email || ""} onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))} className="h-9" placeholder="Email" />
                    <Input value={draft.phone || ""} onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))} className="h-9" placeholder="Phone" />
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={saveEdit} className="bg-primary hover:bg-primary/90 gap-1.5"><Check size={14} /> Save</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditId(null)}><X size={14} /> Cancel</Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold shrink-0">{initials(r.name)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="font-heading font-semibold text-sm text-[#0F172A] truncate">{r.name}</div>
                    <div className="text-xs text-[#64748B] truncate">{[r.role, r.email, r.phone].filter(Boolean).join(" · ") || "—"}</div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => { setEditId(r.id); setDraft(r); }}><Pencil size={15} /></Button>
                  <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/5" onClick={() => onDeleteRep(r.id)}><Trash2 size={15} /></Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}