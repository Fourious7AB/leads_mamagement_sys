import React from "react";
import { motion } from "framer-motion";
import { Building2, AlertTriangle, Clock, ClipboardList, MessageSquare } from "lucide-react";
import { formatCurrency, initials, STAGE_MAP, followUpBucket, requirementLabel, isFollowUpLocked } from "@/lib/crmConstants";
import LeadActions from "./LeadActions";

export default function LeadCard({ lead, onClick, selected, dragHandleProps, snapshot, onLogged }) {
  const stage = STAGE_MAP[lead.stage] || STAGE_MAP.new;
  const isSelected = selected?.id === lead.id;
  const bucket = followUpBucket(lead.next_follow_up);
  // Lost leads never show a follow-up due badge.
  const due = !isFollowUpLocked(lead) && (bucket === "overdue" || bucket === "today");
  const dragging = !!snapshot?.isDragging;
  const reqLabel = requirementLabel(lead);

  return (
    <motion.div
      onClick={onClick}
      {...dragHandleProps}
      whileHover={dragging ? undefined : { y: -2 }}
      animate={{ scale: dragging ? 1.03 : 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      style={dragging ? { boxShadow: "0 16px 32px rgba(15,23,42,0.22)" } : undefined}
      className={`bg-white border rounded-md p-3 cursor-pointer transition-shadow hover:shadow-lg ${
        isSelected ? "border-primary ring-1 ring-primary" : "border-[#E2E8F0]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
            style={{ backgroundColor: stage.color }}
          >
            {initials(lead.name)}
          </div>
          <div className="min-w-0">
            <div className="font-heading font-semibold text-[#0F172A] text-sm truncate">{lead.name}</div>
            <div className="text-xs text-[#64748B] flex items-center gap-1 truncate">
              <Building2 size={11} className="shrink-0" />
              <span className="truncate">{lead.company || "—"}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="font-heading font-bold text-[#0F172A] text-sm">{formatCurrency(lead.value)}</span>
        <span
          className="inline-flex items-center gap-1.5 text-[0.7rem] font-medium px-2 py-0.5 rounded-full"
          style={{ backgroundColor: `${stage.color}14`, color: stage.color }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
          {stage.label}
        </span>
      </div>
      {due && (
        <div
          className="mt-2 flex items-center gap-1 text-[0.7rem] font-semibold"
          style={{ color: bucket === "overdue" ? "#EF4444" : "#F59E0B" }}
        >
          {bucket === "overdue" ? <AlertTriangle size={11} /> : <Clock size={11} />}
          Follow-up {bucket === "overdue" ? "overdue" : "due today"}
        </div>
      )}
      {(reqLabel || lead.remarks) && (
        <div className="mt-2 space-y-1">
          {reqLabel && (
            <div className="flex items-start gap-1.5 text-[0.7rem] text-[#475569]">
              <ClipboardList size={11} className="shrink-0 mt-0.5 text-[#94A3B8]" />
              <span className="truncate" title={reqLabel}>{reqLabel}</span>
            </div>
          )}
          {lead.remarks && (
            <div className="flex items-start gap-1.5 text-[0.7rem] text-[#64748B]">
              <MessageSquare size={11} className="shrink-0 mt-0.5 text-[#94A3B8]" />
              <span className="truncate" title={lead.remarks}>{lead.remarks}</span>
            </div>
          )}
        </div>
      )}
      <div className="mt-2.5 pt-2.5 border-t border-[#E2E8F0] flex items-center justify-between gap-2 text-[0.7rem] text-[#64748B]">
        <span className="truncate">{lead.assigned_to || "Unassigned"}</span>
        <LeadActions lead={lead} variant="compact" onLogged={onLogged} className="shrink-0" />
      </div>
    </motion.div>
  );
}