import React from "react";
import { CheckCircle2, Lock, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SLOTS, meetingSlotKey } from "@/lib/meetingSlots";

function Legend({ color, label }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[#64748B]">
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

export default function MeetingSlotList({ working, meetings, onBook, onCancel }) {
  const byKey = new Map(meetings.map((m) => [meetingSlotKey(m), m]));

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="shrink-0 mb-3">
        <div className="font-heading font-semibold text-[#0F172A] text-sm">Time Slots</div>
        <div className="text-xs text-[#64748B]">45-minute meetings · 9:00 AM – 6:00 PM</div>
        <div className="flex flex-wrap items-center gap-3 text-[0.7rem] mt-2">
          <Legend color="#10B981" label="Available" />
          <Legend color="#EF4444" label="Booked" />
          <Legend color="#CBD5E1" label="Unavailable" />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin space-y-1.5 pr-0.5">
        {SLOTS.map((slot) => {
          const meeting = byKey.get(slot.key);
          const booked = !!meeting;
          const disabled = !working;
          return (
            <div
              key={slot.key}
              className={`flex items-center gap-3 rounded-md border px-3 py-2 ${
                booked
                  ? "border-[#FECACA] bg-[#FEF2F2]"
                  : disabled
                  ? "border-[#E2E8F0] bg-[#F8FAFC]"
                  : "border-[#E2E8F0] bg-white"
              }`}
            >
              <span
                className={`w-[104px] shrink-0 text-xs font-medium ${
                  booked ? "text-[#B91C1C]" : disabled ? "text-[#94A3B8]" : "text-[#0F172A]"
                }`}
              >
                {slot.label}
              </span>

              <div className="flex-1 min-w-0">
                {booked ? (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Lock size={12} className="text-[#EF4444] shrink-0" />
                    <span className="text-xs font-semibold text-[#B91C1C] shrink-0">Booked</span>
                    <span className="text-xs text-[#7F1D1D] truncate">
                      · {meeting.lead_name || "Lead"}
                      {meeting.company ? ` (${meeting.company})` : ""}
                    </span>
                  </div>
                ) : disabled ? (
                  <span className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
                    <Ban size={12} /> Non-working hours
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs text-[#059669]">
                    <CheckCircle2 size={12} /> Available
                  </span>
                )}
              </div>

              {booked ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs shrink-0 text-destructive hover:text-destructive hover:bg-destructive/5"
                  onClick={() => onCancel(meeting)}
                >
                  Cancel
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={disabled}
                  className="h-7 text-xs shrink-0"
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