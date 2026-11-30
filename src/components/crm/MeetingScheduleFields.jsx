import React, { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { SLOTS, formatSlotRange, formatShortDate, isWorkingDay, parseDateKey, toDateKey } from "@/lib/meetingSlots";

const labelClass = "text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block";

// Date + 45-minute slot picker. Slots already booked by any lead are shown but
// cannot be selected, which is what prevents double booking.
export default function MeetingScheduleFields({ dateKey, onDateChange, slotKey, onSlotChange, bookedSlots }) {
  const todayKey = toDateKey(new Date());
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const working = dateKey ? isWorkingDay(parseDateKey(dateKey)) : false;
  const pastDay = dateKey < todayKey;
  const [calendarOpen, setCalendarOpen] = useState(false);
  const selectedDate = dateKey ? parseDateKey(dateKey) : undefined;

  // Sundays are the weekly holiday, so the calendar refuses the click outright.
  const blocked = [{ before: parseDateKey(todayKey) }, { dayOfWeek: [0] }];

  return (
    <div className="space-y-3">
      <div>
        <Label className={labelClass}>Meeting Date</Label>
        <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" className="h-9 w-full justify-start gap-2 font-normal">
              <CalendarDays size={14} className="text-[#64748B]" />
              {dateKey ? formatShortDate(dateKey) : "Select a date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <Calendar
              mode="single"
              selected={selectedDate}
              defaultMonth={selectedDate}
              disabled={blocked}
              classNames={{ day_disabled: "text-muted-foreground opacity-40 line-through" }}
              onSelect={(picked) => {
                if (!picked) return;
                onDateChange(toDateKey(picked));
                onSlotChange("");
                setCalendarOpen(false);
              }}
            />
            <p className="px-3 pb-3 text-[0.7rem] text-[#94A3B8]">Sundays are a weekly holiday.</p>
          </PopoverContent>
        </Popover>
        {dateKey && !working && (
          <p className="text-xs text-destructive mt-1">Meetings can only be booked on working days.</p>
        )}
      </div>

      <div>
        <Label className={labelClass}>45-Minute Time Slot</Label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-52 overflow-y-auto scrollbar-thin pr-0.5">
          {SLOTS.map((slot) => {
            const taken = bookedSlots?.has(`${dateKey}|${slot.key}`);
            const past = pastDay || (dateKey === todayKey && slot.startMin <= nowMin);
            const disabled = !working || taken || past;
            const selected = slotKey === slot.key;
            return (
              <button
                key={slot.key}
                type="button"
                disabled={disabled}
                title={taken ? "Already booked" : undefined}
                onClick={() => onSlotChange(slot.key)}
                className={`h-9 px-2 rounded-md border text-[0.7rem] font-medium transition-colors ${
                  selected
                    ? "bg-primary text-white border-primary"
                    : taken
                    ? "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C] line-through cursor-not-allowed"
                    : disabled
                    ? "bg-[#F8FAFC] border-[#E2E8F0] text-[#CBD5E1] cursor-not-allowed"
                    : "bg-white border-[#E2E8F0] text-[#0F172A] hover:border-primary hover:text-primary"
                }`}
              >
                {formatSlotRange(slot.start, slot.end)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}