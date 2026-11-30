import React from "react";

// Compact status counters, used above the dashboard meeting lists.
export default function MeetingCountChips({ counts }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {counts.map((c) => (
        <span
          key={c.label}
          className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold px-2 py-0.5 rounded-full"
          style={{ backgroundColor: `${c.color}14`, color: c.color }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: c.color }} />
          {c.label} {c.value}
        </span>
      ))}
    </div>
  );
}