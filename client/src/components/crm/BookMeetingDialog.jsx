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
          <DialogTitle>Schedule meeting</DialogTitle>
          <DialogDescription className="sr-only">Pick a lead for this 45-minute slot.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-xl bg-[#FAFAFA] border border-black/[0.08] p-3 space-y-1.5">
            <div className="flex items-center gap-2 text-sm text-[#171717]">
              <CalendarDays size={14} strokeWidth={1.5} className="text-[#737373]" />
              {dateLabel}
            </div>
            <div className="flex items-center gap-2 font-mono text-xs text-[#525252] tabular-nums">
              <Clock size={14} strokeWidth={1.5} className="text-[#737373]" />
              {slot?.label}
            </div>
          </div>

          <div>
            <Label className="text-xs font-medium text-[#737373] mb-1.5 block">Lead</Label>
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
            <Label className="text-xs font-medium text-[#737373] mb-1.5 block">
              Agenda (optional)
            </Label>
            <Textarea
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              rows={3}
              placeholder="Topics for the meeting"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() => lead && onConfirm({ lead, agenda: agenda.trim() })}
            disabled={!lead || saving}
          >
            {saving ? "Booking" : "Confirm booking"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
