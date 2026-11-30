import React, { useEffect, useState } from "react";
import { CalendarDays, Clock, User } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import MeetingScheduleFields from "./MeetingScheduleFields";
import {
  SLOT_MAP, formatShortDate, formatSlotRange, nextWorkingDayKey,
} from "@/lib/meetingSlots";

const labelClass = "text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block";

export default function ScheduleMeetingDialog({ open, onClose, lead, bookedSlots, onSaved }) {
  const { toast } = useToast();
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
        toast({ title: "Slot already booked", description: "Please choose another time slot.", variant: "destructive" });
        return;
      }
      const me = await base44.auth.me().catch(() => null);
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
      toast({ title: "Meeting scheduled", description: `${lead.name} · ${formatShortDate(dateKey)}, ${formatSlotRange(slot.start, slot.end)}` });
      onClose();
    } catch (e) {
      toast({ title: "Failed to schedule meeting", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading">Schedule Meeting</DialogTitle>
          <DialogDescription className="sr-only">Pick a working day and an available 45-minute slot.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1.5">
            <div className="flex items-center gap-2 text-sm text-[#0F172A]">
              <User size={14} className="text-[#64748B]" />
              {lead?.name || "Lead"}
              {lead?.company ? <span className="text-[#64748B]">· {lead.company}</span> : null}
            </div>
            {slot && dateKey && (
              <div className="flex items-center gap-3 text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1.5"><CalendarDays size={12} />{formatShortDate(dateKey)}</span>
                <span className="inline-flex items-center gap-1.5"><Clock size={12} />{formatSlotRange(slot.start, slot.end)}</span>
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
            <Label className={labelClass}>Meeting Notes (optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Agenda or anything to prepare…"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={!canSave} className="bg-primary hover:bg-primary/90">
            {saving ? "Scheduling…" : "Schedule Meeting"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}