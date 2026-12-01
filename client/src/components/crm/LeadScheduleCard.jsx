import React from "react";
import { CalendarClock, BellRing, CheckCircle2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import Field from "./InspectorField";
import { followUpBucket, formatDateTime, followUpLockedNote, hidesFollowUpDate, toWorkingDayInput } from "@/lib/crmConstants";

const BUCKET_STYLE = {
  overdue: { label: "Overdue", dot: "#DC2626", textColor: "#DC2626" },
  today: { label: "Due today", dot: "#D97706", textColor: "#B45309" },
  upcoming: { label: "Upcoming", dot: "#525252", textColor: "#525252" },
  later: { label: "Scheduled", dot: "#737373", textColor: "#737373" },
};

export default function LeadScheduleCard({ draft, set, editing, onComplete, locked = false }) {
  const style = BUCKET_STYLE[followUpBucket(draft.next_follow_up)];
  const canEdit = editing && !locked;
  const hideDate = hidesFollowUpDate(draft);

  return (
    <div className="rounded-xl border border-black/[0.08] p-3 bg-[#FAFAFA] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#525252] flex items-center gap-1.5">
          <BellRing size={14} strokeWidth={1.5} className="text-[#737373]" aria-hidden="true" />
          Next follow-up
        </span>
        {style && (
          <span
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md bg-white border border-black/[0.06]"
            style={{ color: style.textColor }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: style.dot }} />
            {style.label}
          </span>
        )}
      </div>

      {locked && (
        <div className="flex items-start gap-2 rounded-lg border border-[#DC2626]/20 bg-[#FEF2F2] px-3 py-2 text-xs text-[#DC2626]">
          <Lock size={14} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{followUpLockedNote(draft)}</span>
        </div>
      )}

      {hideDate ? null : canEdit ? (
        <Input
          type="datetime-local"
          value={draft.next_follow_up || ""}
          onChange={(e) => set("next_follow_up", toWorkingDayInput(e.target.value))}
          className="h-9 font-mono text-xs"
        />
      ) : (
        <div className="text-sm font-mono text-[#171717] tabular-nums flex items-center gap-2">
          <CalendarClock size={14} strokeWidth={1.5} className="text-[#737373]" aria-hidden="true" />
          {draft.next_follow_up ? formatDateTime(draft.next_follow_up) : "Not scheduled"}
        </div>
      )}

      <Field label="Remarks">
        {canEdit ? (
          <Textarea
            value={draft.remarks || ""}
            onChange={(e) => set("remarks", e.target.value)}
            rows={3}
            placeholder="Notes from the latest interaction"
          />
        ) : (
          <p className="text-sm text-[#171717] whitespace-pre-wrap">{draft.remarks || "No remarks yet"}</p>
        )}
      </Field>

      {onComplete && !locked && (
        <Button size="sm" onClick={onComplete} className="w-full gap-2 h-9">
          <CheckCircle2 size={15} strokeWidth={1.5} /> Complete follow-up
        </Button>
      )}
    </div>
  );
}
