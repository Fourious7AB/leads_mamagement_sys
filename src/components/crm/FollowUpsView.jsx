import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CalendarClock, Clock, ChevronRight, BellRing } from "lucide-react";
import { STAGE_MAP, followUpBucket, formatDateTime, initials, isFollowUpLocked } from "@/lib/crmConstants";

const SECTIONS = [
  { key: "overdue", label: "Overdue", color: "#EF4444", icon: AlertTriangle },
  { key: "today", label: "Due Today", color: "#F59E0B", icon: Clock },
  { key: "upcoming", label: "Next 7 Days", color: "#3B82F6", icon: CalendarClock },
  { key: "later", label: "Later", color: "#64748B", icon: CalendarClock },
];

export default function FollowUpsView({ leads, onSelect }) {
  const groups = useMemo(() => {
    const g = { overdue: [], today: [], upcoming: [], later: [], none: [] };
    // Lost leads never appear in follow-up lists — they take no follow-up activity.
    leads.filter((l) => !isFollowUpLocked(l)).forEach((l) => g[followUpBucket(l.next_follow_up)].push(l));
    ["overdue", "today", "upcoming", "later"].forEach((k) =>
      g[k].sort((a, b) => new Date(a.next_follow_up).getTime() - new Date(b.next_follow_up).getTime())
    );
    return g;
  }, [leads]);

  const summary = [
    { label: "Overdue", value: groups.overdue.length, color: "#EF4444", icon: AlertTriangle },
    { label: "Due Today", value: groups.today.length, color: "#F59E0B", icon: Clock },
    { label: "Next 7 Days", value: groups.upcoming.length, color: "#3B82F6", icon: CalendarClock },
    { label: "Not Scheduled", value: groups.none.length, color: "#94A3B8", icon: BellRing },
  ];

  const scheduled = groups.overdue.length + groups.today.length + groups.upcoming.length + groups.later.length;

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {summary.map((s, index) => {
          const Icon = s.icon;
          return (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.06, ease: "easeOut" }}
              className="bg-white border border-[#E2E8F0] rounded-md p-4 flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-md flex items-center justify-center shrink-0" style={{ backgroundColor: `${s.color}14`, color: s.color }}>
                <Icon size={18} />
              </div>
              <div className="min-w-0">
                <div className="text-[0.7rem] tracking-wide text-[#64748B] font-medium uppercase truncate">{s.label}</div>
                <div className="font-heading font-bold text-[#0F172A] text-2xl leading-tight">{s.value}</div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {SECTIONS.map((sec, secIndex) => {
        const items = groups[sec.key];
        if (items.length === 0) return null;
        const Icon = sec.icon;
        return (
          <motion.div
            key={sec.key}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: secIndex * 0.06, ease: "easeOut" }}
            className="rounded-md border border-[#E2E8F0] bg-white overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center gap-2">
              <Icon size={15} style={{ color: sec.color }} />
              <span className="font-heading font-bold text-[#0F172A] text-sm">{sec.label}</span>
              <span className="text-xs text-[#64748B] font-medium">{items.length}</span>
            </div>
            <div className="divide-y divide-[#F1F5F9]">
              {items.map((lead) => {
                const stage = STAGE_MAP[lead.stage] || STAGE_MAP.new;
                return (
                  <button
                    key={lead.id}
                    onClick={() => onSelect(lead)}
                    className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0" style={{ backgroundColor: stage.color }}>
                      {initials(lead.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-[#0F172A] text-sm truncate">{lead.name}</div>
                      <div className="text-xs text-[#64748B] truncate">{lead.company || "—"}</div>
                    </div>
                    <div className="hidden sm:block text-xs text-[#64748B] shrink-0">{lead.assigned_to || "Unassigned"}</div>
                    <div className="text-xs font-medium shrink-0" style={{ color: sec.color }}>{formatDateTime(lead.next_follow_up)}</div>
                    <ChevronRight size={16} className="text-[#94A3B8] shrink-0" />
                  </button>
                );
              })}
            </div>
          </motion.div>
        );
      })}

      {scheduled === 0 && (
        <div className="text-center py-16 rounded-md border border-dashed border-[#E2E8F0]">
          <CalendarClock size={24} className="mx-auto text-[#CBD5E1] mb-2" />
          <p className="text-sm text-[#64748B]">No follow-ups scheduled.</p>
        </div>
      )}
    </div>
  );
}