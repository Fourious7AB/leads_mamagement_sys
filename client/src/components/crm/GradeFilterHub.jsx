import React from "react";
import { Flame, Sun, Snowflake, Layers } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LEAD_GRADES, LEAD_GRADE_MAP } from "@/lib/crmConstants";

const GRADE_ICONS = {
  hot: Flame,
  warm: Sun,
  cold: Snowflake,
};

/**
 * Centered on-canvas "All grades" filter hub node that bridges the lower all-leads manifold
 * (neon red intake) and the conditional upper filtered manifold (neon green output).
 */
export default function GradeFilterHub({
  gradeFilter = "all",
  onGradeFilterChange,
  totalCount = 0,
  gradeCounts = { hot: 0, warm: 0, cold: 0 },
}) {
  const isFiltered = gradeFilter !== "all";
  const activeGrade = isFiltered ? LEAD_GRADE_MAP[gradeFilter] : null;
  const ActiveIcon = isFiltered ? GRADE_ICONS[gradeFilter] || Flame : Layers;
  const activeCount = isFiltered ? gradeCounts[gradeFilter] ?? 0 : totalCount;

  return (
    <div className="relative z-20 flex flex-col items-center shrink-0">
      <div
        className={`relative w-[256px] rounded-xl bg-white border transition-[border-color,box-shadow] duration-200 ease-unslop ${
          isFiltered
            ? "border-emerald-500/45 shadow-[0_0_0_3px_rgba(0,230,118,0.12),0_10px_28px_rgba(15,23,42,0.1)]"
            : "border-black/[0.14] shadow-[0_0_0_3px_rgba(255,23,68,0.08),0_8px_24px_rgba(15,23,42,0.08)]"
        }`}
      >
        {/* Top neon green manifold rail (visible when a specific grade is active) */}
        {isFiltered && (
          <div
            className="h-[3px] mx-6 rounded-b-full bg-gradient-to-r from-[#00E676]/40 via-[#00FF7B] to-[#00E676]/40 shadow-[0_0_10px_rgba(0,230,118,0.65)]"
            aria-hidden="true"
          />
        )}

        <div className="p-2.5">
          <div className="flex items-center justify-between gap-2 px-1 pb-1.5">
            <span className="text-[11px] font-medium tracking-wide uppercase text-[#737373]">
              Grade Filter Hub
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-mono tabular-nums font-medium ${
                isFiltered
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-500/25"
                  : "bg-rose-50 text-rose-700 border border-rose-500/20"
              }`}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: isFiltered ? "#00C853" : "#FF1744" }}
              />
              {activeCount} {activeCount === 1 ? "lead" : "leads"}
            </span>
          </div>

          <Select value={gradeFilter} onValueChange={onGradeFilterChange}>
            <SelectTrigger
              aria-label="Filter pipeline by lead grade"
              className="h-9 w-full bg-[#FAFAFA] hover:bg-white border-black/[0.12] px-3 text-sm font-medium text-[#171717] gap-2 shadow-none"
            >
              <ActiveIcon
                size={14}
                strokeWidth={1.75}
                className="shrink-0"
                style={{ color: activeGrade ? activeGrade.color : "#525252" }}
                aria-hidden="true"
              />
              <span className="truncate flex-1 text-left">
                <SelectValue placeholder="All grades" />
              </span>
            </SelectTrigger>
            <SelectContent className="min-w-[244px]" align="center">
              <SelectItem value="all">
                <span className="inline-flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#171717] shrink-0" />
                  <span className="font-medium">All grades</span>
                  <span className="text-xs font-mono tabular-nums text-[#737373]">
                    ({totalCount})
                  </span>
                </span>
              </SelectItem>
              {LEAD_GRADES.map((g) => (
                <SelectItem key={g.key} value={g.key}>
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: g.dot }}
                    />
                    <span className="font-medium">{g.label}</span>
                    <span className="text-xs font-mono text-[#737373]">{g.range}</span>
                    <span className="text-xs font-mono tabular-nums text-[#525252]">
                      ({gradeCounts[g.key] ?? 0})
                    </span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Bottom neon red intake manifold rail (always active) */}
        <div
          className="h-[3px] mx-6 rounded-t-full bg-gradient-to-r from-[#FF1744]/40 via-[#FF2A54] to-[#FF1744]/40 shadow-[0_0_10px_rgba(255,23,68,0.6)]"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
