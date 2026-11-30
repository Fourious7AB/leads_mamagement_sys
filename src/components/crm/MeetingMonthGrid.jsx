import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WEEKDAYS, monthGridDays, toDateKey, isWorkingDay, formatMonthLabel } from "@/lib/meetingSlots";

export default function MeetingMonthGrid({ month, onMonthChange, selectedDate, onSelectDate, countByDate }) {
  const days = monthGridDays(month);
  const todayKey = toDateKey(new Date());
  const monthIndex = month.getMonth();

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-md p-3">
      <div className="flex items-center justify-between mb-3">
        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onMonthChange(-1)} aria-label="Previous month">
          <ChevronLeft size={16} />
        </Button>
        <span className="font-heading font-semibold text-sm text-[#0F172A]">{formatMonthLabel(month)}</span>
        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onMonthChange(1)} aria-label="Next month">
          <ChevronRight size={16} />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((d) => (
          <div key={d} className="text-center text-[0.65rem] font-semibold uppercase tracking-wide text-[#94A3B8] py-1">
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
              onClick={() => onSelectDate(key)}
              title={working ? "Office open" : "Office closed (Sunday)"}
              className={`relative h-9 md:h-10 rounded-md text-xs font-medium flex items-center justify-center transition-colors ${
                active
                  ? "bg-primary text-white"
                  : working
                  ? "text-[#0F172A] hover:bg-[#F1F5F9]"
                  : "text-[#CBD5E1] cursor-not-allowed"
              } ${!inMonth && !active ? "opacity-40" : ""}`}
            >
              {d.getDate()}
              {isToday && !active && <span className="absolute bottom-1 w-1 h-1 rounded-full bg-primary" />}
              {count > 0 && (
                <span
                  className={`absolute top-0.5 right-0.5 min-w-[14px] h-[14px] px-0.5 rounded-full text-[0.55rem] font-bold flex items-center justify-center ${
                    active ? "bg-white text-primary" : "bg-[#EF4444] text-white"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}