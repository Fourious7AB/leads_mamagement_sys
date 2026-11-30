import React from "react";
import { MEETING_STATUS_META } from "@/lib/meetingSlots";

export default function MeetingStatusBadge({ status, className = "" }) {
  const meta = MEETING_STATUS_META[status] || MEETING_STATUS_META.upcoming;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[0.7rem] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${className}`}
      style={{ backgroundColor: `${meta.color}14`, color: meta.color }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {meta.label}
    </span>
  );
}