import React from "react";
import { CalendarDays, Clock, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import MeetingStatusBadge from "./MeetingStatusBadge";
import { formatShortDate, formatSlotRange, formatStamp } from "@/lib/meetingSlots";

export default function MeetingRow({ meeting, status, lead, onView, onUpdate, showHistoryMeta = false }) {
  const name = lead?.name || meeting.lead_name || "Lead";
  const company = lead?.company || meeting.company || "";

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 px-4 py-3 border-b border-black/[0.06] last:border-0 hover:bg-[#FAFAFA] transition-colors duration-150 ease-unslop">
      <div className="flex-1 min-w-0">
        <button
          type="button"
          onClick={onView}
          disabled={!onView}
          className="w-fit max-w-full text-sm font-medium text-[#171717] truncate text-left hover:text-primary disabled:hover:text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 rounded-sm"
        >
          {name}
        </button>
        <div className="text-xs text-[#737373] truncate">{company || "—"}</div>
        {meeting.remarks ? (
          <div className="text-xs text-[#525252] truncate mt-0.5">{meeting.remarks}</div>
        ) : null}
        {showHistoryMeta && (
          <div className="text-xs font-mono text-[#737373] tabular-nums mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
            <span>Created {formatStamp(meeting.created_date)}</span>
            <span>Updated {formatStamp(meeting.updated_date)}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:flex-nowrap sm:gap-4 shrink-0">
        <span className="text-xs font-mono text-[#525252] tabular-nums inline-flex items-center gap-1.5 sm:w-[104px] whitespace-nowrap">
          <CalendarDays size={13} strokeWidth={1.5} className="sm:hidden text-[#737373]" aria-hidden="true" />
          {formatShortDate(meeting.date)}
        </span>
        <span className="text-xs font-mono text-[#171717] font-medium tabular-nums inline-flex items-center gap-1.5 sm:w-[144px] whitespace-nowrap">
          <Clock size={13} strokeWidth={1.5} className="text-[#737373] sm:hidden" aria-hidden="true" />
          {formatSlotRange(meeting.start_time, meeting.end_time)}
        </span>
        <div className="sm:w-[112px]">
          <MeetingStatusBadge status={status} />
        </div>
        <div className="sm:w-[76px] flex justify-end shrink-0">
          {onUpdate ? (
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={onUpdate}>Update</Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function EmptyMeetings({ text }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-6 text-[#737373]">
      <History size={18} strokeWidth={1.5} className="mb-1.5" aria-hidden="true" />
      <p className="text-xs">{text}</p>
    </div>
  );
}
