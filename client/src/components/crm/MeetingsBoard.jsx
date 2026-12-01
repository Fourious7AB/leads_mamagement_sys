import React, { useMemo, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import useMeetings from "@/hooks/useMeetings";
import MeetingRow from "./MeetingRow";
import UpdateMeetingDialog from "./UpdateMeetingDialog";
import { groupMeetings, isMeetingActive, meetingStatus } from "@/lib/meetingSlots";

const SECTIONS = [
  { key: "today", title: "Today", accent: "#047857" },
  { key: "upcoming", title: "Upcoming", accent: "#525252" },
  { key: "due", title: "Due and missed", accent: "#DC2626" },
  { key: "completed", title: "Completed", accent: "#16A34A" },
  { key: "rescheduled", title: "Rescheduled", accent: "#D97706" },
  { key: "cancelled", title: "Cancelled", accent: "#737373" },
];

export default function MeetingsBoard({ leads = [], onViewLead }) {
  const { meetings, loading, error, reload, bookedSlots, upsert } = useMeetings();
  const [updating, setUpdating] = useState(null);

  const groups = useMemo(() => groupMeetings(meetings), [meetings]);
  const leadById = useMemo(
    () => Object.fromEntries(leads.map((l) => [l.id, l])),
    [leads]
  );

  return (
    <div className="bg-white border border-black/[0.08] rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-black/[0.08] flex items-center justify-between gap-3">
        <div>
          <h2 className="font-medium text-[#171717] text-sm">Meeting schedule</h2>
          <p className="text-xs text-[#737373]">Scheduled slots and pending outcomes</p>
        </div>
      </div>

      {loading ? (
        <div className="p-4 space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : error ? (
        <div className="p-4 flex items-center justify-between gap-2 text-xs text-[#DC2626] bg-[#FEF2F2]">
          <span className="flex items-center gap-2"><AlertCircle size={14} strokeWidth={1.5} /> {error}</span>
          <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={reload}>Retry</Button>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.08]">
          {SECTIONS.map((section) => {
            const rows = groups[section.key] || [];
            return (
              <div key={section.key}>
                <div className="px-4 py-2 flex items-center justify-between bg-[#FAFAFA]">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: section.accent }} />
                    <span className="text-xs font-medium text-[#525252]">{section.title}</span>
                  </div>
                  <span className="text-xs font-mono text-[#737373] tabular-nums">{rows.length}</span>
                </div>
                {rows.length === 0 ? (
                  <p className="px-4 py-2 text-xs text-[#737373]">None</p>
                ) : (
                  rows.map((m) => (
                    <MeetingRow
                      key={m.id}
                      meeting={m}
                      status={meetingStatus(m)}
                      lead={leadById[m.lead_id]}
                      onView={onViewLead && leadById[m.lead_id] ? () => onViewLead(leadById[m.lead_id]) : undefined}
                      onUpdate={isMeetingActive(m) ? () => setUpdating(m) : undefined}
                    />
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      <UpdateMeetingDialog
        open={!!updating}
        onClose={() => setUpdating(null)}
        meeting={updating}
        bookedSlots={bookedSlots}
        onSaved={upsert}
      />
    </div>
  );
}
