import React, { useEffect, useState } from "react";
import { CalendarDays, Clock } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function BookMeetingDialog({ open, onClose, slot, dateLabel, leads, onConfirm, saving }) {
  const [leadId, setLeadId] = useState("");
  const [agenda, setAgenda] = useState("");

  useEffect(() => {
    if (open) {
      setLeadId("");
      setAgenda("");
    }
  }, [open]);

  const lead = leads.find((l) => l.id === leadId);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">Schedule Meeting</DialogTitle>
          <DialogDescription className="sr-only">Pick a lead for this 45-minute slot.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1.5">
            <div className="flex items-center gap-2 text-sm text-[#0F172A]">
              <CalendarDays size={14} className="text-[#64748B]" />
              {dateLabel}
            </div>
            <div className="flex items-center gap-2 text-sm text-[#0F172A]">
              <Clock size={14} className="text-[#64748B]" />
              {slot?.label}
            </div>
          </div>

          <div>
            <Label className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block">Lead</Label>
            <Select value={leadId} onValueChange={setLeadId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a lead" />
              </SelectTrigger>
              <SelectContent>
                {leads.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.name}
                    {l.company ? ` — ${l.company}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block">
              Agenda (optional)
            </Label>
            <Textarea
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              rows={3}
              placeholder="What will be discussed?"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() => lead && onConfirm({ lead, agenda: agenda.trim() })}
            disabled={!lead || saving}
            className="bg-primary hover:bg-primary/90"
          >
            {saving ? "Booking..." : "Confirm Booking"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}