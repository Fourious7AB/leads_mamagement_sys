import React from "react";
import { CheckCircle2, Lock, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SLOTS, meetingSlotKey } from "@/lib/meetingSlots";

function Legend({ color, label }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[#525252]">
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

export default function MeetingSlotList({ working, meetings, onBook, onCancel, cancellingId }) {
  const byKey = new Map(meetings.map((m) => [meetingSlotKey(m), m]));

  return (
    <div className="flex-1 lg:min-h-0 flex flex-col">
      <div className="shrink-0 mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="font-medium text-[#171717] text-sm">Time slots</div>
          <div className="text-xs text-[#737373]">45-minute meetings · 9:00 AM–6:00 PM</div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Legend color="#16A34A" label="Available" />
          <Legend color="#DC2626" label="Booked" />
          <Legend color="#A3A3A3" label="Unavailable" />
        </div>
      </div>

      <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto scrollbar-thin space-y-2 pr-1">
        {SLOTS.map((slot) => {
          const meeting = byKey.get(slot.key);
          const booked = !!meeting;
          const disabled = !working;
          return (
            <div
              key={slot.key}
              className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border px-3 py-2 ${
                booked
                  ? "border-[#DC2626]/20 bg-[#FEF2F2]"
                  : disabled
                  ? "border-black/[0.06] bg-[#FAFAFA]"
                  : "border-black/[0.08] bg-white"
              }`}
            >
              <span
                className={`sm:w-[164px] shrink-0 font-mono text-xs font-medium tabular-nums whitespace-nowrap ${
                  booked ? "text-[#DC2626]" : disabled ? "text-[#737373]" : "text-[#171717]"
                }`}
              >
                {slot.label}
              </span>

              <div className="order-3 basis-full sm:order-none sm:basis-auto sm:flex-1 min-w-0">
                {booked ? (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Lock size={13} strokeWidth={1.5} className="text-[#DC2626] shrink-0" aria-hidden="true" />
                    <span className="text-xs font-medium text-[#DC2626] shrink-0">Booked</span>
                    <span className="text-xs text-[#7F1D1D] truncate">
                      · {meeting.lead_name || "Lead"}
                      {meeting.company ? ` (${meeting.company})` : ""}
                    </span>
                  </div>
                ) : disabled ? (
                  <span className="flex items-center gap-1.5 text-xs text-[#737373]">
                    <Ban size={13} strokeWidth={1.5} aria-hidden="true" /> Non-working hours
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
                    <CheckCircle2 size={13} strokeWidth={1.5} aria-hidden="true" /> Available
                  </span>
                )}
              </div>

              {booked ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={cancellingId === meeting.id}
                  className="order-2 sm:order-none h-8 sm:h-7 text-xs shrink-0 text-destructive hover:text-destructive hover:bg-destructive/5"
                  onClick={() => onCancel(meeting)}
                >
                  {cancellingId === meeting.id ? "Cancelling" : "Cancel"}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={disabled}
                  className="order-2 sm:order-none h-8 sm:h-7 text-xs shrink-0"
                  onClick={() => onBook(slot)}
                >
                  Book
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
