import React, { useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import useMeetings from "@/hooks/useMeetings";
import {
  toDateKey, parseDateKey, isWorkingDay, formatDayLabel, addMonths, nextWorkingDayKey, OCCUPYING_STATUS,
} from "@/lib/meetingSlots";
import MeetingMonthGrid from "./MeetingMonthGrid";
import MeetingSlotList from "./MeetingSlotList";
import BookMeetingDialog from "./BookMeetingDialog";

// The slot calendar: availability across every lead, driven by the shared
// meetings source so a slot booked here is unavailable everywhere else.
export default function MeetingScheduler({ leads = [] }) {
  const { toast } = useToast();
  const { meetings, loading, upsert } = useMeetings();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  // Opens on the next office day, so a Sunday never greets the user as closed.
  const [selectedDate, setSelectedDate] = useState(() => nextWorkingDayKey());
  const [bookingSlot, setBookingSlot] = useState(null);
  const [saving, setSaving] = useState(false);

  // Only an unresolved booking holds its slot.
  const booked = useMemo(
    () => meetings.filter((m) => m.status === OCCUPYING_STATUS),
    [meetings]
  );

  const countByDate = useMemo(
    () => booked.reduce((acc, m) => {
      if (m.date) acc[m.date] = (acc[m.date] || 0) + 1;
      return acc;
    }, {}),
    [booked]
  );

  const dayMeetings = useMemo(
    () => booked.filter((m) => m.date === selectedDate),
    [booked, selectedDate]
  );

  const working = isWorkingDay(parseDateKey(selectedDate));

  const goToToday = () => {
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(toDateKey(now));
  };

  const handleBook = async ({ lead, agenda }) => {
    if (!bookingSlot) return;
    setSaving(true);
    try {
      // Final guard: re-check against the database so two users cannot claim
      // the same 45-minute window.
      const clash = await base44.entities.Meeting.filter({
        date: selectedDate,
        slot_key: bookingSlot.key,
        status: OCCUPYING_STATUS,
      });
      if (clash.length > 0) {
        toast({ title: "Slot already booked", description: "Please choose another time slot.", variant: "destructive" });
        setBookingSlot(null);
        return;
      }

      const me = await base44.auth.me().catch(() => null);
      const created = await base44.entities.Meeting.create({
        lead_id: lead.id,
        lead_name: lead.name,
        company: lead.company || "",
        date: selectedDate,
        slot_key: bookingSlot.key,
        start_time: bookingSlot.start,
        end_time: bookingSlot.end,
        agenda: agenda || "",
        booked_by: me?.full_name || "",
        status: OCCUPYING_STATUS,
      });
      upsert(created);
      toast({ title: "Meeting scheduled", description: `${lead.name} · ${bookingSlot.label}` });
      setBookingSlot(null);
    } catch (e) {
      toast({ title: "Failed to schedule meeting", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (meeting) => {
    try {
      // Cancelling releases the slot for other leads.
      const updated = await base44.entities.Meeting.update(meeting.id, { status: "cancelled" });
      upsert(updated);
      toast({ title: "Meeting cancelled", description: `${meeting.lead_name || "Lead"} · ${meeting.slot_key}` });
    } catch (e) {
      toast({ title: "Failed to cancel meeting", variant: "destructive" });
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4">
      <div className="lg:w-[340px] shrink-0">
        <MeetingMonthGrid
          month={month}
          onMonthChange={(delta) => setMonth((m) => addMonths(m, delta))}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          countByDate={countByDate}
        />
      </div>

      <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-white border border-[#E2E8F0] rounded-md p-4">
        <div className="flex items-start justify-between gap-3 mb-3 shrink-0">
          <div className="min-w-0">
            <div className="font-heading font-bold text-[#0F172A] text-sm md:text-base truncate">
              {formatDayLabel(selectedDate)}
            </div>
            <div className="text-xs text-[#64748B]">
              {working ? "Office open · 9:00 AM – 6:00 PM" : "Office closed"}
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={goToToday} className="shrink-0">Today</Button>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-[#E2E8F0] border-t-primary rounded-full animate-spin" />
          </div>
        ) : (
          <MeetingSlotList
            working={working}
            meetings={dayMeetings}
            onBook={setBookingSlot}
            onCancel={handleCancel}
          />
        )}
      </div>

      <BookMeetingDialog
        open={!!bookingSlot}
        onClose={() => setBookingSlot(null)}
        slot={bookingSlot}
        dateLabel={formatDayLabel(selectedDate)}
        leads={leads}
        onConfirm={handleBook}
        saving={saving}
      />
    </div>
  );
}