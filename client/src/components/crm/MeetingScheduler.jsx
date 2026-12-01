import React, { useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { extractApiError } from "@/lib/apiClient";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import useMeetings from "@/hooks/useMeetings";
import {
  toDateKey, parseDateKey, isWorkingDay, formatDayLabel, formatShortDate, formatSlotRange, addMonths, nextWorkingDayKey, OCCUPYING_STATUS,
} from "@/lib/meetingSlots";
import MeetingMonthGrid from "./MeetingMonthGrid";
import MeetingSlotList from "./MeetingSlotList";
import BookMeetingDialog from "./BookMeetingDialog";

export default function MeetingScheduler({ leads = [] }) {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const { meetings, loading, upsert } = useMeetings();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => nextWorkingDayKey());
  const [bookingSlot, setBookingSlot] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const booked = useMemo(
    () => meetings.filter((m) => m.status === OCCUPYING_STATUS),
    [meetings]
  );

  const countByDate = useMemo(
    () =>
      booked.reduce((acc, m) => {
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
      const clash = await base44.entities.Meeting.filter({
        date: selectedDate,
        slot_key: bookingSlot.key,
        status: OCCUPYING_STATUS,
      });
      if (clash.length > 0) {
        toast({ title: "Slot already booked", description: "Please choose another time slot", variant: "destructive" });
        setBookingSlot(null);
        return;
      }

      const me = currentUser || await base44.auth.me().catch(() => null);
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
      toast({ title: "Failed to schedule meeting", description: extractApiError(e), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (meeting) => {
    if (!meeting || cancellingId) return;
    setCancellingId(meeting.id);
    try {
      const updated = await base44.entities.Meeting.update(meeting.id, { status: "cancelled" });
      upsert(updated);
      toast({ title: "Meeting cancelled", description: `${meeting.lead_name || "Lead"} · ${meeting.slot_key}` });
      setConfirmCancel(null);
    } catch (e) {
      toast({ title: "Failed to cancel meeting", description: extractApiError(e), variant: "destructive" });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="flex-1 min-w-0 lg:min-h-0 flex flex-col lg:flex-row gap-4">
      <div className="w-full max-w-md mx-auto lg:max-w-none lg:mx-0 lg:w-[336px] shrink-0">
        <MeetingMonthGrid
          month={month}
          onMonthChange={(delta) => setMonth((m) => addMonths(m, delta))}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          countByDate={countByDate}
        />
      </div>

      <div className="flex-1 min-w-0 lg:min-h-0 flex flex-col bg-white border border-black/[0.08] rounded-xl p-4">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4 shrink-0">
          <div className="min-w-0">
            <div className="font-medium text-[#171717] text-base truncate">
              {formatDayLabel(selectedDate)}
            </div>
            <div className="text-xs text-[#737373] mt-0.5">
              {working ? "Office open · 9:00 AM–6:00 PM" : "Office closed"}
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={goToToday} className="shrink-0">
            Today
          </Button>
        </div>

        {loading ? (
          <div className="space-y-2 py-1">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <MeetingSlotList
            working={working}
            meetings={dayMeetings}
            onBook={setBookingSlot}
            onCancel={setConfirmCancel}
            cancellingId={cancellingId}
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

      <AlertDialog open={!!confirmCancel} onOpenChange={(o) => !o && !cancellingId && setConfirmCancel(null)}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this meeting?</AlertDialogTitle>
            <AlertDialogDescription>
              Cancel <span className="font-medium text-[#171717]">{confirmCancel?.lead_name || "Lead"}</span> on{" "}
              {confirmCancel ? `${formatShortDate(confirmCancel.date)}, ${formatSlotRange(confirmCancel.start_time, confirmCancel.end_time)}` : ""}? This opens the slot for other leads.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!cancellingId}>Keep meeting</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleCancel(confirmCancel)}
              disabled={!!cancellingId}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {cancellingId ? "Cancelling" : "Cancel meeting"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
