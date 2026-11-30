import React, { useState } from "react";
import { Plus, CalendarDays, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import useMeetings from "@/hooks/useMeetings";
import { logActivity } from "@/lib/communication";
import MeetingStatusBadge from "./MeetingStatusBadge";
import MeetingRow, { EmptyMeetings } from "./MeetingRow";
import ScheduleMeetingDialog from "./ScheduleMeetingDialog";
import UpdateMeetingDialog from "./UpdateMeetingDialog";
import { meetingStatus, isMeetingActive, formatShortDate, formatSlotRange } from "@/lib/meetingSlots";

// The Meeting section of a lead's update page: schedule, resolve, and review
// the full meeting history for this lead.
export default function LeadMeetingsSection({ lead }) {
  const { bookedSlots, forLead, upsert, loading } = useMeetings();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [updating, setUpdating] = useState(null);

  const mine = forLead(lead.id);
  const active = mine.filter((m) => isMeetingActive(m));
  const history = mine.filter((m) => !isMeetingActive(m));

  const handleScheduled = (meeting) => {
    upsert(meeting);
    logActivity({
      lead,
      type: "meeting",
      summary: `Meeting scheduled for ${formatShortDate(meeting.date)}, ${formatSlotRange(meeting.start_time, meeting.end_time)}`,
    }).catch(() => {});
  };

  const handleUpdated = (records) => {
    upsert(records);
    const list = Array.isArray(records) ? records : [records];
    const newest = list[0];
    logActivity({
      lead,
      type: "meeting",
      summary: newest?.rescheduled_from_id
        ? `Meeting rescheduled to ${formatShortDate(newest.date)}, ${formatSlotRange(newest.start_time, newest.end_time)}`
        : `Meeting marked ${newest?.status} (${formatShortDate(newest?.date)})`,
    }).catch(() => {});
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium flex items-center gap-1.5">
          <CalendarDays size={12} /> Meetings
        </span>
        <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => setScheduleOpen(true)}>
          <Plus size={13} /> Schedule
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-4">
          <div className="w-5 h-5 border-2 border-[#E2E8F0] border-t-primary rounded-full animate-spin" />
        </div>
      ) : active.length === 0 ? (
        <p className="text-xs text-[#94A3B8] py-2">No meetings scheduled for this lead.</p>
      ) : (
        <div className="space-y-2">
          {active.map((m) => {
            const status = meetingStatus(m);
            return (
              <div key={m.id} className="rounded-md border border-[#E2E8F0] p-3 bg-[#F8FAFC]">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-sm font-semibold text-[#0F172A]">{formatShortDate(m.date)}</span>
                  <MeetingStatusBadge status={status} />
                </div>
                <div className="text-xs text-[#64748B] flex items-center gap-1.5">
                  <Clock size={12} /> {formatSlotRange(m.start_time, m.end_time)}
                </div>
                {m.agenda ? (
                  <p className="text-xs text-[#475569] mt-1.5 whitespace-pre-wrap">{m.agenda}</p>
                ) : null}
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full mt-2.5 h-8 text-xs"
                  onClick={() => setUpdating(m)}
                >
                  Update Meeting
                </Button>
              </div>
            );
          })}
        </div>
      )}

      <div>
        <div className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5">Meeting History</div>
        <div className="rounded-md border border-[#E2E8F0] bg-white overflow-hidden">
          {history.length === 0 ? (
            <EmptyMeetings text="No past meetings yet." />
          ) : (
            history.map((m) => (
              <MeetingRow key={m.id} meeting={m} status={meetingStatus(m)} showHistoryMeta />
            ))
          )}
        </div>
      </div>

      <ScheduleMeetingDialog
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        lead={lead}
        bookedSlots={bookedSlots}
        onSaved={handleScheduled}
      />

      <UpdateMeetingDialog
        open={!!updating}
        onClose={() => setUpdating(null)}
        meeting={updating}
        bookedSlots={bookedSlots}
        onSaved={handleUpdated}
      />
    </div>
  );
}