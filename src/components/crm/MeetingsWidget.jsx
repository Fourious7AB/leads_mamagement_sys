import React, { useMemo, useState } from "react";
import { ArrowRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import useMeetings from "@/hooks/useMeetings";
import MeetingRow from "./MeetingRow";
import MeetingCountChips from "./MeetingCountChips";
import UpdateMeetingDialog from "./UpdateMeetingDialog";
import { groupMeetings, meetingStatus } from "@/lib/meetingSlots";

// Dashboard widget: what is due, what is on today, and what is coming next.
export default function MeetingsWidget({ leads = [], onViewLead, onViewAll }) {
  const { meetings, loading, bookedSlots, upsert } = useMeetings();
  const [updating, setUpdating] = useState(null);

  const groups = useMemo(() => groupMeetings(meetings), [meetings]);
  const leadById = useMemo(() => Object.fromEntries(leads.map((l) => [l.id, l])), [leads]);

  const focus = useMemo(
    () => [...groups.due, ...groups.today, ...groups.upcoming].slice(0, 5),
    [groups]
  );

  const counts = [
    { label: "Today", value: groups.today.length, color: "#8B5CF6" },
    { label: "Due", value: groups.due.length, color: "#EF4444" },
    { label: "Upcoming", value: groups.upcoming.length, color: "#3B82F6" },
    { label: "Completed", value: groups.completed.length, color: "#10B981" },
  ];

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-md">
      <div className="px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarDays size={15} className="text-primary shrink-0" />
          <span className="font-heading font-bold text-[#0F172A] text-sm shrink-0">Meetings</span>
          <div className="hidden md:block ml-1 min-w-0">
            <MeetingCountChips counts={counts} />
          </div>
        </div>
        <Button size="sm" variant="ghost" className="h-7 text-xs gap-1 shrink-0" onClick={onViewAll}>
          View all <ArrowRight size={13} />
        </Button>
      </div>

      <div className="md:hidden px-4 pb-2.5">
        <MeetingCountChips counts={counts} />
      </div>

      {loading ? (
        <div className="flex justify-center py-4">
          <div className="w-5 h-5 border-2 border-[#E2E8F0] border-t-primary rounded-full animate-spin" />
        </div>
      ) : focus.length === 0 ? (
        <p className="px-4 py-3 text-xs text-[#94A3B8] border-t border-[#E2E8F0]">
          No due or upcoming meetings.
        </p>
      ) : (
        <div className="border-t border-[#E2E8F0]">
          {focus.map((m) => (
            <MeetingRow
              key={m.id}
              meeting={m}
              status={meetingStatus(m)}
              lead={leadById[m.lead_id]}
              onView={onViewLead && leadById[m.lead_id] ? () => onViewLead(leadById[m.lead_id]) : undefined}
              onUpdate={() => setUpdating(m)}
            />
          ))}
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