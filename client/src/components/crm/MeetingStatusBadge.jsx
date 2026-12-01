import React from "react";
import { MEETING_STATUS_META } from "@/lib/meetingSlots";

export default function MeetingStatusBadge({ status, className = "" }) {
  const meta = MEETING_STATUS_META[status] || MEETING_STATUS_META.upcoming;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md bg-[#F4F4F5] border border-black/[0.06] whitespace-nowrap ${className}`}
      style={{ color: meta.textColor || meta.color }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {meta.label}
    </span>
  );
}
