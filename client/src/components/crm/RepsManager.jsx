import React, { useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { extractApiError } from "@/lib/apiClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, Pencil, Check, X } from "lucide-react";
import { initials } from "@/lib/crmConstants";

const empty = { name: "", email: "", phone: "", role: "Sales Rep" };

export default function RepsManager({ open, onClose, reps = [], onAddRep, onUpdateRep, onDeleteRep }) {
  const { toast } = useToast();
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [draft, setDraft] = useState({});
  const [adding, setAdding] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmRep, setConfirmRep] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const add = async () => {
    if (!form.name.trim() || adding) return;
    setAdding(true);
    try {
      await onAddRep({ ...form, name: form.name.trim() });
      setForm(empty);
      toast({ title: "Salesperson added" });
    } catch (e) {
      toast({ title: "Could not add salesperson", description: extractApiError(e), variant: "destructive" });
    } finally {
      setAdding(false);
    }
  };

  const saveEdit = async () => {
    if (!draft.name?.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      await onUpdateRep(editId, { ...draft, name: draft.name.trim() });
      setEditId(null);
      toast({ title: "Salesperson updated" });
    } catch (e) {
      toast({ title: "Could not update salesperson", description: extractApiError(e), variant: "destructive" });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmRep || deleting) return;
    setDeleting(true);
    try {
      await onDeleteRep(confirmRep.id);
      setConfirmRep(null);
      toast({ title: "Salesperson removed" });
    } catch (e) {
      toast({ title: "Could not remove salesperson", description: extractApiError(e), variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Sales team</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-[#737373] -mt-2">Add salespeople so leads can be assigned to them</p>

          <div className="rounded-xl border border-black/[0.08] p-3 bg-[#FAFAFA] space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Full name *" className="h-9" />
              <Input value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} placeholder="Role" className="h-9" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="Email" className="h-9" />
              <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="Phone" className="h-9 font-mono" />
            </div>
            <Button onClick={add} disabled={!form.name.trim() || adding} className="w-full gap-2">
              <Plus size={15} strokeWidth={1.5} /> {adding ? "Adding" : "Add salesperson"}
            </Button>
          </div>

          <div className="space-y-2 max-h-[320px] overflow-y-auto scrollbar-thin pr-1">
            {reps.length === 0 && (
              <div className="text-center text-sm text-[#737373] py-8">No salespeople yet</div>
            )}
            {reps.map((r) => (
              <div key={r.id} className="border border-black/[0.08] rounded-xl p-3 bg-white">
                {editId === r.id ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input value={draft.name || ""} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} className="h-9" placeholder="Name" />
                      <Input value={draft.role || ""} onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value }))} className="h-9" placeholder="Role" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input value={draft.email || ""} onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))} className="h-9" placeholder="Email" />
                      <Input value={draft.phone || ""} onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))} className="h-9 font-mono" placeholder="Phone" />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" disabled={!draft.name?.trim() || savingEdit} onClick={saveEdit} className="gap-1.5">
                        <Check size={14} strokeWidth={1.5} /> {savingEdit ? "Saving" : "Save"}
                      </Button>
                      <Button size="sm" variant="ghost" disabled={savingEdit} onClick={() => setEditId(null)}>
                        <X size={14} strokeWidth={1.5} /> Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] border border-black/[0.06] text-[#525252] flex items-center justify-center text-xs font-medium shrink-0">
                      {initials(r.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm text-[#171717] truncate">{r.name}</div>
                      <div className="text-xs text-[#737373] truncate">{[r.role, r.email, r.phone].filter(Boolean).join(" · ") || "—"}</div>
                    </div>
                    <Button size="icon" variant="ghost" aria-label={`Edit ${r.name}`} onClick={() => { setEditId(r.id); setDraft(r); }}>
                      <Pencil size={15} strokeWidth={1.5} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove ${r.name}`}
                      className="text-destructive hover:text-destructive hover:bg-destructive/5"
                      onClick={() => setConfirmRep(r)}
                    >
                      <Trash2 size={15} strokeWidth={1.5} />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmRep} onOpenChange={(o) => !o && !deleting && setConfirmRep(null)}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove salesperson?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove <span className="font-medium text-[#171717]">{confirmRep?.name}</span> from your sales team list? Existing leads assigned to them keep their current owner name.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {deleting ? "Removing" : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
