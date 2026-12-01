import React from "react";
import { Flame, Sun, Snowflake } from "lucide-react";
import { LEAD_GRADE_MAP, getLeadGradeSnapshot } from "@/lib/leadScoring";

const ICONS = {
  hot: Flame,
  warm: Sun,
  cold: Snowflake,
};

export default function LeadScoreBadge({
  lead,
  grade: gradeProp,
  score: scoreProp,
  compact = false,
  showScore = true,
  className = "",
}) {
  const snap = lead ? getLeadGradeSnapshot(lead) : null;
  const gradeKey = gradeProp || snap?.grade || "cold";
  const score = scoreProp !== undefined ? scoreProp : snap?.score ?? 10;
  const info = LEAD_GRADE_MAP[gradeKey] || LEAD_GRADE_MAP.cold;
  const Icon = ICONS[gradeKey] || Snowflake;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium whitespace-nowrap tabular-nums ${
        compact ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-xs"
      } ${className}`}
      style={{
        backgroundColor: info.bg,
        borderColor: info.border,
        color: info.textColor,
      }}
      title={`${info.label} lead (${info.range} pts) · Score ${score}/100`}
    >
      <Icon size={compact ? 11 : 12} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      <span>{info.label}</span>
      {showScore && <span className="font-mono opacity-85">{score}</span>}
    </span>
  );
}
