import React from "react";

// Compact status counters used on the dashboard meetings bar.
export default function MeetingCountChips({ counts }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {counts.map((c) => (
        <span
          key={c.label}
          className="inline-flex items-center gap-1.5 text-xs text-[#525252] tabular-nums"
        >
          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
          <span>{c.label}</span>
          <span className="font-mono font-medium" style={{ color: c.value > 0 ? (c.textColor || "#171717") : "#737373" }}>
            {c.value}
          </span>
        </span>
      ))}
    </div>
  );
}
