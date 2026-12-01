import React, { useEffect, useState } from "react";
import { CheckCircle2, XCircle, RefreshCw, AlertTriangle } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { extractApiError } from "@/lib/apiClient";
import { useToast } from "@/components/ui/use-toast";
import MeetingScheduleFields from "./MeetingScheduleFields";
import { SLOT_MAP, formatShortDate, formatSlotRange, nextWorkingDayKey } from "@/lib/meetingSlots";

const labelClass = "text-xs font-medium text-[#737373] mb-1.5 block";

const ACTIONS = [
  { key: "completed", label: "Completed", icon: CheckCircle2, color: "#15803D" },
  { key: "cancelled", label: "Cancelled", icon: XCircle, color: "#525252" },
  { key: "rescheduled", label: "Rescheduled", icon: RefreshCw, color: "#B45309" },
  { key: "missed", label: "Missed", icon: AlertTriangle, color: "#DC2626" },
];

export default function UpdateMeetingDialog({ open, onClose, meeting, bookedSlots, initialAction = "completed", onSaved }) {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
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
        const clash = await base44.entities.Meeting.filter({
          date: newDateKey,
          slot_key: newSlot.key,
          status: "booked",
        });
        if (clash.length > 0) {
          toast({ title: "Slot already booked", description: "Choose another time slot", variant: "destructive" });
          return;
        }
        const me = currentUser || await base44.auth.me().catch(() => null);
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
      toast({ title: "Failed to update meeting", description: extractApiError(e), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Update meeting</DialogTitle>
          <DialogDescription className="sr-only">Record the outcome of this meeting.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-xl bg-[#FAFAFA] border border-black/[0.08] p-3">
            <div className="text-sm font-medium text-[#171717] truncate">{meeting.lead_name || "Lead"}</div>
            <div className="text-xs font-mono text-[#737373] mt-0.5 tabular-nums">
              {formatShortDate(meeting.date)} · {formatSlotRange(meeting.start_time, meeting.end_time)}
            </div>
          </div>

          <div>
            <Label className={labelClass}>Outcome</Label>
            <div className="grid grid-cols-2 gap-2">
              {ACTIONS.map((a) => {
                const Icon = a.icon;
                const active = action === a.key;
                return (
                  <button
                    key={a.key}
                    type="button"
                    onClick={() => setAction(a.key)}
                    className={`h-10 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 ease-unslop ${
                      active
                        ? "text-white border-transparent"
                        : "bg-white border-black/[0.08] text-[#525252] hover:bg-[#F4F4F5]"
                    }`}
                    style={active ? { backgroundColor: a.color } : undefined}
                  >
                    <Icon size={15} strokeWidth={1.5} />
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
            <Label className={labelClass}>Remarks {action === "completed" ? "" : "(optional)"}</Label>
            <Textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={3}
              placeholder={action === "completed" ? "Summary of what was agreed" : "Add a note"}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={!canSave}>
            {saving ? "Saving" : "Save update"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
