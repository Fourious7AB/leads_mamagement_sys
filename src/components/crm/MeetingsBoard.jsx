import React, { useMemo, useState } from "react";
import useMeetings from "@/hooks/useMeetings";
import MeetingRow from "./MeetingRow";
import UpdateMeetingDialog from "./UpdateMeetingDialog";
import { groupMeetings, isMeetingActive, meetingStatus } from "@/lib/meetingSlots";

const SECTIONS = [
  { key: "today", title: "Today's Meetings", accent: "#8B5CF6" },
  { key: "upcoming", title: "Upcoming Meetings", accent: "#3B82F6" },
  { key: "due", title: "Due / Missed Meetings", accent: "#EF4444" },
  { key: "completed", title: "Completed Meetings", accent: "#10B981" },
  { key: "rescheduled", title: "Rescheduled Meetings", accent: "#F59E0B" },
  { key: "cancelled", title: "Cancelled Meetings", accent: "#64748B" },
];

// The full meetings board: every meeting grouped by where it stands, with the
// action each one needs.
export default function MeetingsBoard({ leads = [], onViewLead }) {
  const { meetings, loading, bookedSlots, upsert } = useMeetings();
  const [updating, setUpdating] = useState(null);

  const groups = useMemo(() => groupMeetings(meetings), [meetings]);
  const leadById = useMemo(
    () => Object.fromEntries(leads.map((l) => [l.id, l])),
    [leads]
  );

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-md">
      <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
        <div>
          <h2 className="font-heading font-bold text-[#0F172A] text-sm">Meetings</h2>
          <p className="text-xs text-[#64748B]">Every scheduled meeting and the action it needs</p>
        </div>
        {loading && (
          <div className="w-4 h-4 border-2 border-[#E2E8F0] border-t-primary rounded-full animate-spin" />
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-7 h-7 border-4 border-[#E2E8F0] border-t-primary rounded-full animate-spin" />
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0]">
          {SECTIONS.map((section) => {
            const rows = groups[section.key] || [];
            return (
              <div key={section.key}>
                <div className="px-4 py-2 flex items-center gap-2 bg-[#F8FAFC]">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: section.accent }} />
                  <span className="text-[0.7rem] tracking-wide uppercase font-semibold text-[#475569]">
                    {section.title}
                  </span>
                  <span className="text-[0.7rem] font-bold text-[#94A3B8]">{rows.length}</span>
                </div>
                {rows.length === 0 ? (
                  <p className="px-4 py-2.5 text-xs text-[#94A3B8]">None</p>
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