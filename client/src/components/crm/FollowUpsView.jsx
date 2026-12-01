import React, { useMemo } from "react";
import { AlertTriangle, CalendarClock, Clock, ChevronRight } from "lucide-react";
import { STAGE_MAP, followUpBucket, formatDateTime, initials, isFollowUpLocked, leadRef } from "@/lib/crmConstants";

const SECTIONS = [
  { key: "overdue", label: "Overdue", color: "#DC2626", textColor: "#DC2626", icon: AlertTriangle },
  { key: "today", label: "Due today", color: "#D97706", textColor: "#B45309", icon: Clock },
  { key: "upcoming", label: "Next 7 days", color: "#525252", textColor: "#171717", icon: CalendarClock },
  { key: "later", label: "Later", color: "#737373", textColor: "#525252", icon: CalendarClock },
];

export default function FollowUpsView({ leads, onSelect }) {
  const groups = useMemo(() => {
    const g = { overdue: [], today: [], upcoming: [], later: [], none: [] };
    leads.filter((l) => !isFollowUpLocked(l)).forEach((l) => g[followUpBucket(l.next_follow_up)].push(l));
    ["overdue", "today", "upcoming", "later"].forEach((k) =>
      g[k].sort((a, b) => new Date(a.next_follow_up).getTime() - new Date(b.next_follow_up).getTime())
    );
    return g;
  }, [leads]);

  const summary = [
    {
      label: "Overdue",
      value: groups.overdue.length,
      meta: groups.overdue.length ? "Requires outreach" : "None overdue",
      valueClass: groups.overdue.length > 0 ? "text-[#DC2626]" : "text-[#171717]",
    },
    {
      label: "Due today",
      value: groups.today.length,
      meta: "Scheduled for today",
      valueClass: groups.today.length > 0 ? "text-[#B45309]" : "text-[#171717]",
    },
    {
      label: "Next 7 days",
      value: groups.upcoming.length,
      meta: "Upcoming week",
      valueClass: "text-[#171717]",
    },
    {
      label: "Not scheduled",
      value: groups.none.length,
      meta: "Open leads without date",
      valueClass: "text-[#737373]",
    },
  ];

  const scheduled = groups.overdue.length + groups.today.length + groups.upcoming.length + groups.later.length;

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="bg-white border border-black/[0.08] rounded-xl grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-black/[0.06] overflow-hidden">
        {summary.map((s) => (
          <div key={s.label} className="px-4 py-3 min-w-0">
            <div className="text-xs text-[#737373] truncate">{s.label}</div>
            <div className={`text-2xl font-medium tabular-nums mt-1 ${s.valueClass}`}>{s.value}</div>
            <div className="text-xs text-[#737373] mt-0.5 truncate">{s.meta}</div>
          </div>
        ))}
      </div>

      {SECTIONS.map((sec) => {
        const items = groups[sec.key];
        if (items.length === 0) return null;
        const Icon = sec.icon;
        return (
          <div key={sec.key} className="rounded-xl border border-black/[0.08] bg-white overflow-hidden">
            <div className="px-4 py-3 border-b border-black/[0.08] flex items-center gap-2 bg-[#FAFAFA]">
              <Icon size={16} strokeWidth={1.5} style={{ color: sec.color }} aria-hidden="true" />
              <span className="font-medium text-[#171717] text-sm">{sec.label}</span>
              <span className="font-mono text-xs text-[#737373] tabular-nums">{items.length}</span>
            </div>
            <div className="divide-y divide-black/[0.06]">
              {items.map((lead) => {
                const stage = STAGE_MAP[lead.stage] || STAGE_MAP.new;
                return (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => onSelect(lead)}
                    className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-[#FAFAFA] transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/25"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] border border-black/[0.06] flex items-center justify-center text-[#525252] text-xs font-medium shrink-0">
                      {initials(lead.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-[#171717] text-sm truncate">{lead.name}</span>
                        <span className="font-mono text-xs text-[#737373] hidden sm:inline shrink-0">{leadRef(lead)}</span>
                      </div>
                      <div className="text-xs text-[#737373] truncate">{lead.company || "—"}</div>
                      <div className="sm:hidden text-xs font-mono font-medium tabular-nums mt-1" style={{ color: sec.textColor }}>
                        {formatDateTime(lead.next_follow_up)}
                      </div>
                    </div>
                    <span
                      className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md bg-[#F4F4F5] border border-black/[0.06] shrink-0"
                      style={{ color: stage.textColor || stage.color }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
                      {stage.label}
                    </span>
                    <div className="hidden sm:block text-xs text-[#525252] shrink-0 w-28 truncate text-right">
                      {lead.assigned_to || "Unassigned"}
                    </div>
                    <div className="hidden sm:block text-xs font-mono font-medium tabular-nums shrink-0 w-32 text-right" style={{ color: sec.textColor }}>
                      {formatDateTime(lead.next_follow_up)}
                    </div>
                    <ChevronRight size={16} strokeWidth={1.5} className="text-[#737373] shrink-0" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {scheduled === 0 && (
        <div className="text-center py-16 rounded-xl border border-dashed border-black/[0.12] bg-white">
          <CalendarClock size={20} strokeWidth={1.5} className="mx-auto text-[#737373] mb-2" />
          <p className="font-medium text-sm text-[#171717]">No follow-ups scheduled</p>
          <p className="text-xs text-[#737373] mt-1">Open any lead to set a next follow-up date and reminder</p>
        </div>
      )}
    </div>
  );
}
