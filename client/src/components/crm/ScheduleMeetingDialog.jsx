import React, { useEffect, useState } from "react";
import { CalendarDays, Clock, User } from "lucide-react";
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
import {
  SLOT_MAP, formatShortDate, formatSlotRange, nextWorkingDayKey,
} from "@/lib/meetingSlots";

const labelClass = "text-xs font-medium text-[#737373] mb-1.5 block";

export default function ScheduleMeetingDialog({ open, onClose, lead, bookedSlots, onSaved }) {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const [dateKey, setDateKey] = useState("");
  const [slotKey, setSlotKey] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setDateKey(nextWorkingDayKey());
      setSlotKey("");
      setNotes("");
    }
  }, [open]);

  const slot = SLOT_MAP[slotKey];
  const clash = bookedSlots?.has(`${dateKey}|${slotKey}`);
  const canSave = !!lead && !!dateKey && !!slot && !clash && !saving;

  const submit = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const clashCheck = await base44.entities.Meeting.filter({
        date: dateKey,
        slot_key: slot.key,
        status: "booked",
      });
      if (clashCheck.length > 0) {
        toast({ title: "Slot already booked", description: "Choose another time slot", variant: "destructive" });
        return;
      }
      const me = currentUser || await base44.auth.me().catch(() => null);
      const created = await base44.entities.Meeting.create({
        lead_id: lead.id,
        lead_name: lead.name,
        company: lead.company || "",
        date: dateKey,
        slot_key: slot.key,
        start_time: slot.start,
        end_time: slot.end,
        agenda: notes.trim(),
        status: "booked",
        booked_by: me?.full_name || "",
      });
      onSaved?.(created);
      toast({
        title: "Meeting scheduled",
        description: `${lead.name} · ${formatShortDate(dateKey)}, ${formatSlotRange(slot.start, slot.end)}`,
      });
      onClose();
    } catch (e) {
      toast({ title: "Failed to schedule meeting", description: extractApiError(e), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Schedule meeting</DialogTitle>
          <DialogDescription className="sr-only">Pick a working day and an available 45-minute slot.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-xl bg-[#FAFAFA] border border-black/[0.08] p-3 space-y-1.5">
            <div className="flex items-center gap-2 text-sm text-[#171717]">
              <User size={14} strokeWidth={1.5} className="text-[#737373]" />
              {lead?.name || "Lead"}
              {lead?.company ? <span className="text-[#737373]">· {lead.company}</span> : null}
            </div>
            {slot && dateKey && (
              <div className="flex items-center gap-3 font-mono text-xs text-[#525252] tabular-nums">
                <span className="inline-flex items-center gap-1.5"><CalendarDays size={12} strokeWidth={1.5} />{formatShortDate(dateKey)}</span>
                <span className="inline-flex items-center gap-1.5"><Clock size={12} strokeWidth={1.5} />{formatSlotRange(slot.start, slot.end)}</span>
              </div>
            )}
          </div>

          <MeetingScheduleFields
            dateKey={dateKey}
            onDateChange={setDateKey}
            slotKey={slotKey}
            onSlotChange={setSlotKey}
            bookedSlots={bookedSlots}
          />

          <div>
            <Label className={labelClass}>Meeting notes (optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Agenda or preparation notes"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={!canSave}>
            {saving ? "Scheduling" : "Schedule meeting"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
