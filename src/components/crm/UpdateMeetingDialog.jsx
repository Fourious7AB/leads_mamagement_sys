import React, { useEffect, useState } from "react";
import { CheckCircle2, XCircle, RefreshCw, AlertTriangle } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import MeetingScheduleFields from "./MeetingScheduleFields";
import { SLOT_MAP, formatShortDate, formatSlotRange, nextWorkingDayKey } from "@/lib/meetingSlots";

const labelClass = "text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block";

const ACTIONS = [
  { key: "completed", label: "Completed", icon: CheckCircle2, color: "#10B981" },
  { key: "cancelled", label: "Cancelled", icon: XCircle, color: "#64748B" },
  { key: "rescheduled", label: "Rescheduled", icon: RefreshCw, color: "#F59E0B" },
  { key: "missed", label: "Missed / Due", icon: AlertTriangle, color: "#EF4444" },
];

// Resolves a scheduled meeting: completed, cancelled, rescheduled or missed.
export default function UpdateMeetingDialog({ open, onClose, meeting, bookedSlots, initialAction = "completed", onSaved }) {
  const { toast } = useToast();
  const [action, setAction] = useState(initialAction);
  const [remarks, setRemarks] = useState("");
  const [newDateKey, setNewDateKey] = useState("");
  const [newSlotKey, setNewSlotKey] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setAction(initialAction);
      setRemarks("");
      setNewDateKey(nextWorkingDayKey());
      setNewSlotKey("");
    }
  }, [open, initialAction]);

  if (!meeting) return null;

  const newSlot = SLOT_MAP[newSlotKey];
  const newSlotTaken = bookedSlots?.has(`${newDateKey}|${newSlotKey}`);
  const canSave = action === "rescheduled"
    ? !!newSlot && !newSlotTaken && !saving
    : !saving;

  const submit = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      if (action === "rescheduled") {
        // Re-check against the database so two reps cannot claim the same slot.
        const clash = await base44.entities.Meeting.filter({
          date: newDateKey,
          slot_key: newSlot.key,
          status: "booked",
        });
        if (clash.length > 0) {
          toast({ title: "Slot already booked", description: "Please choose another time slot.", variant: "destructive" });
          return;
        }
        const me = await base44.auth.me().catch(() => null);
        // Create the replacement first: if it fails nothing has changed.
        const created = await base44.entities.Meeting.create({
          lead_id: meeting.lead_id,
          lead_name: meeting.lead_name,
          company: meeting.company || "",
          date: newDateKey,
          slot_key: newSlot.key,
          start_time: newSlot.start,
          end_time: newSlot.end,
          agenda: meeting.agenda || "",
          status: "booked",
          booked_by: me?.full_name || meeting.booked_by || "",
          rescheduled_from_id: meeting.id,
        });
        const old = await base44.entities.Meeting.update(meeting.id, {
          status: "rescheduled",
          previous_date: meeting.date,
          previous_slot_key: meeting.slot_key,
          remarks: remarks.trim(),
        });
        onSaved?.([created, old]);
        toast({
          title: "Meeting rescheduled",
          description: `${meeting.lead_name || "Lead"} · ${formatShortDate(newDateKey)}, ${formatSlotRange(newSlot.start, newSlot.end)}`,
        });
      } else {
        const patch = { status: action, remarks: remarks.trim() };
        if (action === "completed") patch.completed_at = new Date().toISOString();
        const updated = await base44.entities.Meeting.update(meeting.id, patch);
        onSaved?.(updated);
        toast({ title: `Meeting marked ${action}`, description: meeting.lead_name || "Lead" });
      }
      onClose();
    } catch (e) {
      toast({ title: "Failed to update meeting", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading">Update Meeting</DialogTitle>
          <DialogDescription className="sr-only">Record the outcome of this meeting.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3">
            <div className="text-sm font-semibold text-[#0F172A] truncate">{meeting.lead_name || "Lead"}</div>
            <div className="text-xs text-[#64748B] mt-0.5">
              {formatShortDate(meeting.date)} · {formatSlotRange(meeting.start_time, meeting.end_time)}
            </div>
          </div>

          <div>
            <Label className={labelClass}>Status</Label>
            <div className="grid grid-cols-2 gap-1.5">
              {ACTIONS.map((a) => {
                const Icon = a.icon;
                const active = action === a.key;
                return (
                  <button
                    key={a.key}
                    type="button"
                    onClick={() => setAction(a.key)}
                    className={`h-10 rounded-md border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      active ? "text-white border-transparent" : "bg-white border-[#E2E8F0] text-[#64748B] hover:border-[#CBD5E1]"
                    }`}
                    style={active ? { backgroundColor: a.color } : undefined}
                  >
                    <Icon size={14} />
                    {a.label}
                  </button>
                );
              })}
            </div>
          </div>

          {action === "rescheduled" && (
            <MeetingScheduleFields
              dateKey={newDateKey}
              onDateChange={setNewDateKey}
              slotKey={newSlotKey}
              onSlotChange={setNewSlotKey}
              bookedSlots={bookedSlots}
            />
          )}

          <div>
            <Label className={labelClass}>Remarks / Notes {action === "completed" ? "" : "(optional)"}</Label>
            <Textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={3}
              placeholder={action === "completed" ? "What was discussed and agreed?" : "Add a note…"}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={!canSave} className="bg-primary hover:bg-primary/90">
            {saving ? "Saving…" : "Save Update"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}