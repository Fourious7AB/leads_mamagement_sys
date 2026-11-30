import React from "react";
import { CalendarClock, BellRing, CheckCircle2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import Field from "./InspectorField";
import { followUpBucket, formatDateTime, followUpLockedNote, hidesFollowUpDate, toWorkingDayInput } from "@/lib/crmConstants";

const BUCKET_STYLE = {
  overdue: { label: "Overdue", color: "#EF4444" },
  today: { label: "Due today", color: "#F59E0B" },
  upcoming: { label: "Upcoming", color: "#3B82F6" },
  later: { label: "Scheduled", color: "#64748B" },
};

export default function LeadScheduleCard({ draft, set, editing, onComplete, locked = false }) {
  const style = BUCKET_STYLE[followUpBucket(draft.next_follow_up)];
  // A closed lead keeps every follow-up field read-only, even in edit mode.
  const canEdit = editing && !locked;
  // A won deal or a delivered project schedules nothing more, so its date is hidden.
  const hideDate = hidesFollowUpDate(draft);

  return (
    <div className="rounded-md border border-[#E2E8F0] p-3 bg-[#F8FAFC] space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium flex items-center gap-1.5">
          <BellRing size={12} /> Next Follow-Up
        </span>
        {style && (
          <span className="text-[0.7rem] font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: `${style.color}14`, color: style.color }}>
            {style.label}
          </span>
        )}
      </div>

      {locked && (
        <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          <Lock size={13} className="mt-0.5 shrink-0" />
          <span>{followUpLockedNote(draft)}</span>
        </div>
      )}

      {hideDate ? null : canEdit ? (
        <Input
          type="datetime-local"
          value={draft.next_follow_up || ""}
          onChange={(e) => set("next_follow_up", toWorkingDayInput(e.target.value))}
          className="h-9"
        />
      ) : (
        <div className="text-sm text-[#0F172A] flex items-center gap-1.5">
          <CalendarClock size={13} className="text-[#64748B]" />
          {draft.next_follow_up ? formatDateTime(draft.next_follow_up) : "Not scheduled"}
        </div>
      )}

      <Field label="Remarks">
        {canEdit ? (
          <Textarea
            value={draft.remarks || ""}
            onChange={(e) => set("remarks", e.target.value)}
            rows={3}
            placeholder="Details from the latest interaction…"
          />
        ) : (
          <p className="text-sm text-[#0F172A] whitespace-pre-wrap">{draft.remarks || "No remarks yet."}</p>
        )}
      </Field>

      {onComplete && !locked && (
        <Button size="sm" onClick={onComplete} className="w-full bg-primary hover:bg-primary/90 gap-1.5 h-9">
          <CheckCircle2 size={15} /> Complete Follow-Up
        </Button>
      )}
    </div>
  );
}