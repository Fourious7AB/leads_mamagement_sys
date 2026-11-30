import React, { useEffect, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { logActivity } from "@/lib/communication";

// Quick add/edit of a saved lead's mobile number, without entering full edit mode.
export default function QuickMobileEdit({ lead, canEdit, onSaved }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setValue(lead?.phone || "");
  }, [open, lead?.id, lead?.phone]);

  if (!canEdit) return null;

  const hasNumber = !!lead?.phone;
  const canSave = value.trim().length > 0 && !saving;

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const updated = await base44.entities.Lead.update(lead.id, { phone: value.trim() });
      // Every change to a customer's details belongs in their history.
      logActivity({
        lead: updated,
        type: "note",
        summary: `Mobile no. changed from ${lead?.phone || "—"} to ${value.trim()}`,
      }).catch(() => {});
      onSaved?.(updated);
      toast({ title: "Mobile no. saved", description: `${updated.name} · ${value.trim()}` });
      setOpen(false);
    } catch (e) {
      toast({ title: "Failed to save mobile no.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => setOpen(true)}
        className="h-7 px-2 text-xs gap-1 shrink-0 text-[#64748B] hover:text-[#0F172A]"
      >
        {hasNumber ? <Pencil size={12} /> : <Plus size={12} />}
        {hasNumber ? "Edit" : "Add"}
      </Button>

      <Dialog open={open} onOpenChange={(o) => !saving && setOpen(o)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-heading">Mobile No.</DialogTitle>
            <DialogDescription className="text-xs text-[#64748B]">
              {lead?.name || "Lead"}
            </DialogDescription>
          </DialogHeader>

          <div>
            <Label className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block">
              Mobile Number
            </Label>
            <Input
              type="tel"
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && save()}
              placeholder="+91 98765 43210"
            />
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={save} disabled={!canSave} className="bg-primary hover:bg-primary/90">
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}