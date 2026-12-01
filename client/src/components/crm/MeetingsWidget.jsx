import React, { useMemo, useState } from "react";
import { ArrowRight, CalendarDays, AlertCircle, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import useMeetings from "@/hooks/useMeetings";
import MeetingRow from "./MeetingRow";
import MeetingCountChips from "./MeetingCountChips";
import UpdateMeetingDialog from "./UpdateMeetingDialog";
import { groupMeetings, meetingStatus, formatShortDate, formatSlotRange } from "@/lib/meetingSlots";

// Compact dashboard bar: surfaces the next urgent meeting without crowding the Kanban board.
export default function MeetingsWidget({ leads = [], onViewLead, onViewAll }) {
  const { meetings, loading, error, reload, bookedSlots, upsert } = useMeetings();
  const [updating, setUpdating] = useState(null);
  const [expanded, setExpanded] = useState(false);

  const groups = useMemo(() => groupMeetings(meetings), [meetings]);
  const leadById = useMemo(() => Object.fromEntries(leads.map((l) => [l.id, l])), [leads]);

  const focus = useMemo(
    () => [...groups.due, ...groups.today, ...groups.upcoming].slice(0, 5),
    [groups]
  );

  const nextMeeting = focus[0];
  const nextStatus = nextMeeting ? meetingStatus(nextMeeting) : null;
  const nextLead = nextMeeting ? leadById[nextMeeting.lead_id] : null;

  const counts = [
    { label: "Today", value: groups.today.length, color: "#047857", textColor: "#047857" },
    { label: "Due", value: groups.due.length, color: "#DC2626", textColor: "#DC2626" },
    { label: "Upcoming", value: groups.upcoming.length, color: "#525252", textColor: "#525252" },
    { label: "Completed", value: groups.completed.length, color: "#16A34A", textColor: "#15803D" },
  ];

  return (
    <div className="bg-white border border-black/[0.08] rounded-xl">
      <div className="px-4 py-2.5 md:py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="flex items-center gap-2 shrink-0">
            <CalendarDays size={16} strokeWidth={1.5} className="text-[#737373]" aria-hidden="true" />
            <span className="font-medium text-[#171717] text-sm">Meetings</span>
          </div>

          <div className="hidden lg:block">
            <MeetingCountChips counts={counts} />
          </div>

          {!loading && !error && nextMeeting && (
            <div className="hidden xl:flex items-center gap-2 min-w-0 pl-3 border-l border-black/[0.08] text-xs">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: nextStatus === "due" ? "#DC2626" : "#047857" }}
              />
              <span className="text-[#737373] shrink-0">{nextStatus === "due" ? "Due:" : "Next:"}</span>
              <button
                type="button"
                disabled={!nextLead || !onViewLead}
                onClick={() => nextLead && onViewLead?.(nextLead)}
                className="font-medium text-[#171717] hover:text-primary truncate disabled:hover:text-[#171717]"
              >
                {nextLead?.name || nextMeeting.lead_name || "Lead"}
              </button>
              <span className="font-mono text-[#525252] tabular-nums shrink-0">
                {formatShortDate(nextMeeting.date)} · {formatSlotRange(nextMeeting.start_time, nextMeeting.end_time)}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!loading && !error && nextMeeting && !expanded && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2.5 text-xs"
              onClick={() => setUpdating(nextMeeting)}
            >
              Update
            </Button>
          )}
          {focus.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs gap-1 text-[#525252]"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? "Hide" : `${focus.length} scheduled`}
              {expanded ? <ChevronUp size={14} strokeWidth={1.5} /> : <ChevronDown size={14} strokeWidth={1.5} />}
            </Button>
          )}
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs gap-1" onClick={onViewAll}>
            All meetings <ArrowRight size={14} strokeWidth={1.5} />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="px-4 py-2 border-t border-black/[0.06]">
          <Skeleton className="h-8 w-full" />
        </div>
      ) : error ? (
        <div className="px-4 py-2 border-t border-black/[0.06] flex items-center justify-between gap-2 text-xs text-[#DC2626] bg-[#FEF2F2] rounded-b-xl">
          <span className="flex items-center gap-2"><AlertCircle size={14} strokeWidth={1.5} /> {error}</span>
          <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={reload}>Retry</Button>
        </div>
      ) : expanded && focus.length > 0 ? (
        <div className="border-t border-black/[0.06]">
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
      ) : null}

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
