import React from "react";
import { Clock } from "lucide-react";
import LeadScoreBadge from "./LeadScoreBadge";

export default function LeadScoreMeter({
  result,
  daysSinceResponse = 0,
  isFrozen = false,
  compact = false,
}) {
  const { score, rawScore, positivePoints, manualNegativePoints, inactivityPenalty, grade, gradeInfo } = result;
  const clampedPct = Math.max(0, Math.min(100, score));

  return (
    <div
      className={`rounded-xl border border-black/[0.08] bg-white ${compact ? "p-3" : "p-4"} space-y-3`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-[#737373]">Lead score</div>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="font-mono text-2xl font-medium text-[#171717] tabular-nums leading-none">
              {score}
            </span>
            <span className="font-mono text-xs text-[#737373] tabular-nums">/ 100</span>
            {rawScore < 0 && (
              <span className="font-mono text-[11px] text-[#737373] tabular-nums">
                (raw {rawScore})
              </span>
            )}
          </div>
        </div>
        <LeadScoreBadge grade={grade} score={score} showScore={false} />
      </div>

      {/* 3-zone threshold scale (0-39 Cold | 40-69 Warm | 70-100 Hot) */}
      <div className="space-y-1.5">
        <div
          className="relative h-2 w-full rounded-full bg-[#F4F4F5] overflow-hidden"
          role="progressbar"
          aria-label="Lead qualification score"
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {/* Threshold ticks at 40 and 70 */}
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-[40%] w-px bg-black/[0.14] z-10"
          />
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-[70%] w-px bg-black/[0.14] z-10"
          />
          <div
            className="h-full rounded-full origin-left transition-[transform,background-color] duration-200 ease-unslop"
            style={{
              transform: `scaleX(${clampedPct / 100})`,
              backgroundColor: gradeInfo.color,
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#737373] font-mono tabular-nums">
          <span>0–39 Cold</span>
          <span>40–69 Warm</span>
          <span>70–100 Hot</span>
        </div>
      </div>

      {/* Breakdown chips */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 border-t border-black/[0.06] text-xs font-mono tabular-nums">
        <span className="text-[#047857]">+{positivePoints} positive</span>
        <span className={manualNegativePoints < 0 ? "text-[#DC2626]" : "text-[#737373]"}>
          {manualNegativePoints} negative
        </span>
        <span className={inactivityPenalty < 0 ? "text-[#B45309]" : "text-[#737373]"}>
          {inactivityPenalty} auto
        </span>
      </div>

      {inactivityPenalty < 0 && !isFrozen && (
        <div className="flex items-center gap-1.5 rounded-lg bg-[#FFFBEB] border border-[#D97706]/25 px-2.5 py-1.5 text-xs text-[#92400E]">
          <Clock size={13} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
          <span className="tabular-nums">
            No customer response for {daysSinceResponse}d ({inactivityPenalty} pts applied automatically)
          </span>
        </div>
      )}
    </div>
  );
}
