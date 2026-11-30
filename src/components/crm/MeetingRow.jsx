import React from "react";
import { CalendarDays, Clock, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import MeetingStatusBadge from "./MeetingStatusBadge";
import { formatShortDate, formatSlotRange, formatStamp } from "@/lib/meetingSlots";

// One meeting line in a list. Renders as a stacked card on mobile and a
// four-column row on desktop.
export default function MeetingRow({ meeting, status, lead, onView, onUpdate, showHistoryMeta = false }) {
  const name = lead?.name || meeting.lead_name || "Lead";
  const company = lead?.company || meeting.company || "";

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 px-3 py-2.5 border-b border-[#E2E8F0] last:border-0 hover:bg-[#F8FAFC] transition-colors">
      <div className="flex-1 min-w-0">
        <button
          onClick={onView}
          disabled={!onView}
          className="text-sm font-semibold text-[#0F172A] truncate text-left hover:text-primary disabled:hover:text-[#0F172A]"
        >
          {name}
        </button>
        <div className="text-xs text-[#64748B] truncate">{company || "—"}</div>
        {meeting.remarks ? (
          <div className="text-xs text-[#475569] truncate mt-0.5">{meeting.remarks}</div>
        ) : null}
        {showHistoryMeta && (
          <div className="text-[0.65rem] text-[#94A3B8] mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
            <span>Created {formatStamp(meeting.created_date)}</span>
            <span>Updated {formatStamp(meeting.updated_date)}</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <span className="text-xs text-[#64748B] inline-flex items-center gap-1.5 sm:w-[104px]">
          <CalendarDays size={12} className="sm:hidden" />
          {formatShortDate(meeting.date)}
        </span>
        <span className="text-xs text-[#0F172A] font-medium inline-flex items-center gap-1.5 sm:w-[132px]">
          <Clock size={12} className="text-[#94A3B8] sm:hidden" />
          {formatSlotRange(meeting.start_time, meeting.end_time)}
        </span>
        <div className="sm:w-[110px]">
          <MeetingStatusBadge status={status} />
        </div>
        {onUpdate && (
          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={onUpdate}>Update</Button>
        )}
      </div>
    </div>
  );
}

export function EmptyMeetings({ text }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-6 text-[#94A3B8]">
      <History size={20} className="mb-1.5" />
      <p className="text-xs">{text}</p>
    </div>
  );
}