import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, CalendarClock, AlertCircle } from "lucide-react";
import { suggestNextFollowUp, formatDateTime, isFollowUpLocked, toWorkingDayInput } from "@/lib/crmConstants";

const OUTCOMES = [
  { key: "call", label: "Call" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "email", label: "Email" },
  { key: "meeting", label: "Meeting" },
  { key: "follow_up", label: "Follow-Up" },
  { key: "note", label: "Note" },
];

// Records the finished conversation, saves the remarks, and schedules the next follow-up.
export default function CompleteFollowUpDialog({ open, lead, onClose, onDone }) {
  const [remarks, setRemarks] = useState("");
  const [outcome, setOutcome] = useState("call");
  const [nextFollowUp, setNextFollowUp] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !lead) return;
    setRemarks(lead.remarks || "");
    setOutcome("call");
    setNextFollowUp(suggestNextFollowUp(3));
    setError("");
  }, [open, lead?.id]);

  // A lost lead accepts no follow-up activity — this dialog stays closed for it.
  if (isFollowUpLocked(lead)) return null;

  const submit = async () => {
    if (!remarks.trim()) {
      setError("Add a remark about what happened on this follow-up.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const today = new Date().toISOString().slice(0, 10);
      const saved = await base44.entities.Lead.update(lead.id, {
        remarks: remarks.trim(),
        next_follow_up: toWorkingDayInput(nextFollowUp) || "",
        last_contact_date: today,
      });
      await base44.entities.ContactLog.create({
        lead_id: lead.id,
        type: outcome,
        summary: remarks.trim(),
        occurred_at: today,
        logged_by: lead.assigned_to && lead.assigned_to !== "Unassigned" ? lead.assigned_to : "",
      });
      onDone?.({ ...lead, ...saved });
    } catch (e) {
      setError(e?.message || "Could not save this follow-up. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="sm:max-w-[460px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading">Complete Follow-Up</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
            <div className="text-sm font-medium text-[#0F172A] truncate">{lead?.name}</div>
            <div className="text-xs text-[#64748B] flex items-center gap-1.5 mt-0.5">
              <CalendarClock size={12} />
              Current: {lead?.next_follow_up ? formatDateTime(lead.next_follow_up) : "Not scheduled"}
            </div>
          </div>

          <div>
            <Label className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block">
              Interaction
            </Label>
            <Select value={outcome} onValueChange={setOutcome}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                {OUTCOMES.map((o) => <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block">
              Remarks *
            </Label>
            <Textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={3}
              placeholder="What was discussed, and what happens next?"
            />
          </div>

          <div>
            <Label className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block">
              Next Follow-Up
            </Label>
            <Input
              type="datetime-local"
              value={nextFollowUp}
              onChange={(e) => setNextFollowUp(toWorkingDayInput(e.target.value))}
              className="h-9"
            />
            <p className="text-[0.7rem] text-[#94A3B8] mt-1">
              Pre-filled 3 days out — adjust it, or clear it if no follow-up is needed. The lead leaves the due list
              until this date arrives.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={saving} className="bg-primary hover:bg-primary/90 gap-1.5">
            <CheckCircle2 size={15} /> {saving ? "Saving…" : "Complete & Schedule Next"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}