import React from "react";
import { Building2, AlertTriangle, Clock, ClipboardList, MessageSquare } from "lucide-react";
import { formatCurrency, STAGE_MAP, followUpBucket, requirementLabel, isFollowUpLocked, leadRef } from "@/lib/crmConstants";
import { getLeadGradeSnapshot } from "@/lib/leadScoring";
import LeadActions from "./LeadActions";
import LeadScoreBadge from "./LeadScoreBadge";

export default function LeadCard({
  lead,
  onClick,
  selected,
  dragHandleProps,
  snapshot,
  onLogged,
  showStageBadge = true,
}) {
  const stage = STAGE_MAP[lead.stage] || STAGE_MAP.new;
  const isSelected = selected?.id === lead.id;
  const bucket = followUpBucket(lead.next_follow_up);
  const due = !isFollowUpLocked(lead) && (bucket === "overdue" || bucket === "today");
  const dragging = !!snapshot?.isDragging;
  const reqLabel = requirementLabel(lead);
  const scoreSnap = getLeadGradeSnapshot(lead);

  return (
    <div
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget && e.target.closest("a,button,input,select,textarea")) return;
        if (e.key === "Enter") {
          e.preventDefault();
          onClick?.();
        }
      }}
      {...dragHandleProps}
      style={dragging ? { boxShadow: "0 12px 28px rgba(0,0,0,0.12)", transform: "scale(1.01)" } : undefined}
      className={`bg-white border rounded-xl p-3 cursor-pointer transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 ${
        isSelected
          ? "border-primary ring-1 ring-primary/30"
          : "border-black/[0.08] hover:border-black/[0.18]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-medium text-[#171717] text-sm leading-snug truncate">{lead.name}</div>
          <div className="text-xs text-[#737373] flex items-center gap-1.5 mt-0.5 truncate">
            <Building2 size={12} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{lead.company || "—"}</span>
          </div>
        </div>
        <span className="font-mono text-xs text-[#737373] tabular-nums shrink-0">{leadRef(lead)}</span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="font-mono font-medium text-[#171717] text-sm tabular-nums">
          {formatCurrency(lead.value)}
        </span>
        <div className="flex items-center gap-1.5 min-w-0">
          <LeadScoreBadge grade={scoreSnap.grade} score={scoreSnap.score} compact />
          {showStageBadge && (
            <span
              className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md bg-[#F4F4F5] border border-black/[0.06] truncate"
              style={{ color: stage.textColor || stage.color }}
            >
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: stage.color }} />
              {stage.label}
            </span>
          )}
        </div>
      </div>

      {scoreSnap.inactivityPenalty < 0 && (
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#B45309] tabular-nums">
          <Clock size={11} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
          No response {scoreSnap.daysSinceResponse}d ({scoreSnap.inactivityPenalty} pts)
        </div>
      )}

      {due && (
        <div
          className="mt-2 flex items-center gap-1.5 text-xs font-medium"
          style={{ color: bucket === "overdue" ? "#DC2626" : "#B45309" }}
        >
          {bucket === "overdue" ? (
            <AlertTriangle size={12} strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Clock size={12} strokeWidth={1.5} aria-hidden="true" />
          )}
          Follow-up {bucket === "overdue" ? "overdue" : "due today"}
        </div>
      )}

      {(reqLabel || lead.remarks) && (
        <div className="mt-2 space-y-1">
          {reqLabel && (
            <div className="flex items-start gap-1.5 text-xs text-[#525252]">
              <ClipboardList size={12} strokeWidth={1.5} className="shrink-0 mt-0.5 text-[#737373]" aria-hidden="true" />
              <span className="truncate" title={reqLabel}>{reqLabel}</span>
            </div>
          )}
          {lead.remarks && (
            <div className="flex items-start gap-1.5 text-xs text-[#737373]">
              <MessageSquare size={12} strokeWidth={1.5} className="shrink-0 mt-0.5 text-[#737373]" aria-hidden="true" />
              <span className="truncate" title={lead.remarks}>{lead.remarks}</span>
            </div>
          )}
        </div>
      )}

      <div className="mt-3 pt-2 border-t border-black/[0.06] flex items-center justify-between gap-2 text-xs text-[#737373]">
        <span className="truncate">{lead.assigned_to || "Unassigned"}</span>
        <LeadActions lead={lead} variant="compact" onLogged={onLogged} className="shrink-0" />
      </div>
    </div>
  );
}
