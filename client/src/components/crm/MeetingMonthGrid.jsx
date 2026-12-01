import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WEEKDAYS, monthGridDays, toDateKey, isWorkingDay, formatMonthLabel, formatDayLabel } from "@/lib/meetingSlots";

export default function MeetingMonthGrid({ month, onMonthChange, selectedDate, onSelectDate, countByDate }) {
  const days = monthGridDays(month);
  const todayKey = toDateKey(new Date());
  const monthIndex = month.getMonth();

  return (
    <div className="bg-white border border-black/[0.08] rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onMonthChange(-1)} aria-label="Previous month">
          <ChevronLeft size={16} strokeWidth={1.5} />
        </Button>
        <span className="font-medium text-sm text-[#171717]">{formatMonthLabel(month)}</span>
        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onMonthChange(1)} aria-label="Next month">
          <ChevronRight size={16} strokeWidth={1.5} />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((d) => (
          <div key={d} className="text-center text-xs font-medium text-[#737373] py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const key = toDateKey(d);
          const inMonth = d.getMonth() === monthIndex;
          const active = key === selectedDate;
          const isToday = key === todayKey;
          const count = countByDate[key] || 0;
          const working = isWorkingDay(d);
          return (
            <button
              key={key}
              type="button"
              disabled={!working}
              aria-pressed={active}
              aria-label={`${formatDayLabel(key)}, ${working ? `${count} booked` : "office closed"}`}
              onClick={() => onSelectDate(key)}
              title={working ? "Office open" : "Office closed (Sunday)"}
              className={`relative h-10 rounded-lg text-xs font-mono tabular-nums flex flex-col items-center justify-center transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 ${
                active
                  ? "bg-primary text-white font-medium"
                  : working
                  ? inMonth
                    ? "text-[#171717] hover:bg-[#F4F4F5]"
                    : "text-[#737373] hover:bg-[#F4F4F5]"
                  : "text-[#A3A3A3] cursor-not-allowed"
              }`}
            >
              <span className="leading-none">{d.getDate()}</span>
              <span className="mt-1 h-1 flex items-center gap-0.5">
                {count > 0 ? (
                  Array.from({ length: Math.min(count, 3) }).map((_, i) => (
                    <span
                      key={i}
                      className={`w-1 h-1 rounded-full ${active ? "bg-white" : "bg-primary"}`}
                    />
                  ))
                ) : isToday ? (
                  <span className={`w-1 h-1 rounded-full ${active ? "bg-white" : "bg-[#171717]"}`} />
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 pt-3 border-t border-black/[0.06] flex items-center justify-between text-xs text-[#737373]">
        <span>Mon–Sat open</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-primary" />
          Booked slot
        </span>
      </div>
    </div>
  );
}
