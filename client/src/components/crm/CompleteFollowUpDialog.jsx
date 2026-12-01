import React, { useState, useEffect, useId } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, CalendarClock, AlertCircle, Check, X } from "lucide-react";
import { suggestNextFollowUp, formatDateTime, isFollowUpLocked, toWorkingDayInput } from "@/lib/crmConstants";
import { OUTREACH_CONTACT_TYPES } from "@/lib/leadScoring";

const OUTCOMES = [
  { key: "call", label: "Call" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "email", label: "Email" },
  { key: "meeting", label: "Meeting" },
  { key: "follow_up", label: "Follow-up" },
  { key: "note", label: "Note" },
];

export default function CompleteFollowUpDialog({ open, lead, onClose, onDone }) {
  const uid = useId();
  const [remarks, setRemarks] = useState("");
  const [outcome, setOutcome] = useState("call");
  const [contactedCustomer, setContactedCustomer] = useState(true);
  const [nextFollowUp, setNextFollowUp] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !lead) return;
    setRemarks(lead.remarks || "");
    setOutcome("call");
    setContactedCustomer(true);
    setNextFollowUp(suggestNextFollowUp(3));
    setError("");
  }, [open, lead?.id]);

  if (isFollowUpLocked(lead)) return null;

  const isOutreach = OUTREACH_CONTACT_TYPES.has(outcome);

  const submit = async () => {
    if (!remarks.trim()) {
      setError("Add a remark about this follow-up");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const today = new Date().toISOString().slice(0, 10);
      const leadPatch = {
        remarks: remarks.trim(),
        next_follow_up: toWorkingDayInput(nextFollowUp) || "",
      };
      if (!isOutreach || contactedCustomer) {
        leadPatch.last_contact_date = today;
      }

      const saved = await base44.entities.Lead.update(lead.id, leadPatch);
      const logPayload = {
        lead_id: lead.id,
        type: outcome,
        summary: remarks.trim(),
        occurred_at: today,
        logged_by: lead.assigned_to && lead.assigned_to !== "Unassigned" ? lead.assigned_to : "",
      };
      if (isOutreach) {
        logPayload.contacted_customer = contactedCustomer;
      }
      await base44.entities.ContactLog.create(logPayload);

      // Re-fetch lead so freshly recalculated inactivity penalty & grade are reflected immediately
      let refreshed = { ...lead, ...saved };
      try {
        refreshed = await base44.entities.Lead.get(lead.id);
      } catch {
        // fallback to saved
      }
      onDone?.(refreshed);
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
          <DialogTitle>Complete follow-up</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div className="rounded-xl border border-black/[0.08] bg-[#FAFAFA] px-3 py-2">
            <div className="text-sm font-medium text-[#171717] truncate">{lead?.name}</div>
            <div className="text-xs font-mono text-[#737373] flex items-center gap-1.5 mt-0.5 tabular-nums">
              <CalendarClock size={12} strokeWidth={1.5} />
              Current: {lead?.next_follow_up ? formatDateTime(lead.next_follow_up) : "Not scheduled"}
            </div>
          </div>

          <div>
            <Label className="text-xs font-medium text-[#737373] mb-1.5 block">Interaction</Label>
            <Select value={outcome} onValueChange={setOutcome}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                {OUTCOMES.map((o) => <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {isOutreach && (
            <div className="rounded-xl border border-black/[0.08] bg-[#FAFAFA] px-3 py-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs font-medium text-[#171717]">Contacted customer?</Label>
                <div
                  role="radiogroup"
                  aria-label="Contacted customer"
                  className="inline-flex items-center rounded-lg border border-black/[0.08] bg-white p-0.5"
                >
                  <label
                    className={`relative inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors duration-150 ease-unslop has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/30 ${
                      contactedCustomer
                        ? "bg-primary text-white shadow-sm"
                        : "text-[#525252] hover:text-[#171717]"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${uid}-followup-contacted`}
                      value="yes"
                      checked={contactedCustomer}
                      onChange={() => setContactedCustomer(true)}
                      className="sr-only"
                    />
                    <Check size={12} strokeWidth={2} aria-hidden="true" />
                    Yes
                  </label>
                  <label
                    className={`relative inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors duration-150 ease-unslop has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-destructive/30 ${
                      !contactedCustomer
                        ? "bg-[#DC2626] text-white shadow-sm"
                        : "text-[#525252] hover:text-[#171717]"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${uid}-followup-contacted`}
                      value="no"
                      checked={!contactedCustomer}
                      onChange={() => setContactedCustomer(false)}
                      className="sr-only"
                    />
                    <X size={12} strokeWidth={2} aria-hidden="true" />
                    No
                  </label>
                </div>
              </div>
              <p className="text-[11px] text-[#737373] leading-snug">
                {contactedCustomer
                  ? "Resets the 7-day (-10) and 30-day (-20) no-response deduction."
                  : "Keeps the no-response clock running toward 7d (-10) / 30d (-20) reductions."}
              </p>
            </div>
          )}

          <div>
            <Label className="text-xs font-medium text-[#737373] mb-1.5 block">Remarks *</Label>
            <Textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={3}
              placeholder="Summary of the call or message and next step"
            />
          </div>

          <div>
            <Label className="text-xs font-medium text-[#737373] mb-1.5 block">Next follow-up</Label>
            <Input
              type="datetime-local"
              value={nextFollowUp}
              onChange={(e) => setNextFollowUp(toWorkingDayInput(e.target.value))}
              className="h-9 font-mono text-xs"
            />
            <p className="text-xs text-[#737373] mt-1">
              Pre-filled 3 days out. Adjust or clear if no further follow-up is needed.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-[#FEF2F2] border border-[#DC2626]/20 px-3 py-2 text-xs text-[#DC2626]">
              <AlertCircle size={14} strokeWidth={1.5} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="button" onClick={submit} disabled={saving} className="gap-2">
            <CheckCircle2 size={15} strokeWidth={1.5} /> {saving ? "Saving" : "Complete & schedule next"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
