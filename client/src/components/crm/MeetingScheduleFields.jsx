import React, { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { SLOTS, formatSlotRange, formatShortDate, isWorkingDay, parseDateKey, toDateKey } from "@/lib/meetingSlots";

const labelClass = "text-xs font-medium text-[#737373] mb-1.5 block";

export default function MeetingScheduleFields({ dateKey, onDateChange, slotKey, onSlotChange, bookedSlots }) {
  const todayKey = toDateKey(new Date());
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const working = dateKey ? isWorkingDay(parseDateKey(dateKey)) : false;
  const pastDay = dateKey < todayKey;
  const [calendarOpen, setCalendarOpen] = useState(false);
  const selectedDate = dateKey ? parseDateKey(dateKey) : undefined;

  const blocked = [{ before: parseDateKey(todayKey) }, { dayOfWeek: [0] }];

  return (
    <div className="space-y-3">
      <div>
        <Label className={labelClass}>Meeting date</Label>
        <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" className="h-9 w-full justify-start gap-2 font-normal font-mono text-xs">
              <CalendarDays size={14} strokeWidth={1.5} className="text-[#737373]" aria-hidden="true" />
              {dateKey ? formatShortDate(dateKey) : "Select a date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" collisionPadding={8} className="w-auto p-0">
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
            <p className="px-3 pb-3 text-xs text-[#737373]">Sundays are closed</p>
          </PopoverContent>
        </Popover>
        {dateKey && !working && (
          <p className="text-xs text-destructive mt-1">Meetings can only be booked Monday through Saturday</p>
        )}
      </div>

      <div>
        <Label className={labelClass}>45-minute time slot</Label>
        <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto scrollbar-thin pr-1">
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
                className={`h-9 px-2 rounded-lg border font-mono text-xs font-medium tabular-nums whitespace-nowrap transition-colors duration-150 ease-unslop ${
                  selected
                    ? "bg-primary text-white border-primary"
                    : taken
                    ? "bg-[#FEF2F2] border-[#DC2626]/20 text-[#DC2626] line-through cursor-not-allowed"
                    : disabled
                    ? "bg-[#FAFAFA] border-black/[0.06] text-[#A3A3A3] cursor-not-allowed"
                    : "bg-white border-black/[0.08] text-[#171717] hover:border-primary hover:text-primary"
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
