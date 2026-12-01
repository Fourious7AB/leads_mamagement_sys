import React from "react";
import { LayoutDashboard, Users, BarChart3, Settings, LifeBuoy, CalendarClock, Handshake } from "lucide-react";
import { Image } from "@/components/ui/image";
import { VAIS_LOGO } from "@/lib/brand";

const WORKSPACE_NAV = [
  { key: "pipeline", icon: LayoutDashboard, label: "Pipeline" },
  { key: "followups", icon: CalendarClock, label: "Follow-ups" },
  { key: "meetings", icon: Handshake, label: "Meetings" },
  { key: "leads", icon: Users, label: "Leads" },
];

const INSIGHTS_NAV = [
  { key: "reports", icon: BarChart3, label: "Reports" },
];

function NavItem({ item, active, badge, onClick }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      aria-label={badge ? `${item.label} (${badge} due)` : item.label}
      onClick={onClick}
      className={`w-full h-9 px-3 rounded-lg flex items-center gap-2 text-sm transition-[color,background-color,border-color] duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 ${
        active
          ? "bg-white text-[#171717] font-medium border border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
          : "text-[#525252] border border-transparent hover:bg-black/[0.04] hover:text-[#171717]"
      }`}
    >
      <span className="w-4 h-4 flex items-center justify-center shrink-0">
        <Icon size={16} strokeWidth={1.5} className={active ? "text-primary" : "text-[#737373]"} aria-hidden="true" />
      </span>
      <span className="flex-1 text-left truncate">{item.label}</span>
      {badge ? (
        <span className="font-mono text-xs tabular-nums text-[#DC2626] shrink-0">
          {badge > 99 ? "99+" : badge}
        </span>
      ) : null}
    </button>
  );
}

export default function Sidebar({ view = "pipeline", onNavigate, onHelp, followUpCount = 0 }) {
  return (
    <aside className="hidden md:flex flex-col w-[240px] shrink-0 bg-[#F4F4F5] border-r border-black/[0.08] p-4">
      <div className="flex items-center gap-3 px-1 py-1">
        <div className="w-9 h-9 shrink-0 flex items-center justify-center">
          <Image src={VAIS_LOGO} alt="VAIS" fittingType="fit" className="w-full h-full mix-blend-multiply" />
        </div>
        <div className="min-w-0">
          <div className="text-base font-semibold text-[#171717] leading-none truncate">Vais CRM</div>
          <div className="text-xs text-[#737373] mt-1 leading-none truncate">Lead desk</div>
        </div>
      </div>

      <div className="mt-6">
        <div className="px-3 mb-2 text-xs font-medium text-[#737373]">Workspace</div>
        <div className="space-y-1">
          {WORKSPACE_NAV.map((item) => (
            <NavItem
              key={item.key}
              item={item}
              active={view === item.key}
              badge={item.key === "followups" && followUpCount > 0 ? followUpCount : null}
              onClick={() => onNavigate?.(item.key)}
            />
          ))}
        </div>
      </div>

      <div className="mt-6">
        <div className="px-3 mb-2 text-xs font-medium text-[#737373]">Analytics</div>
        <div className="space-y-1">
          {INSIGHTS_NAV.map((item) => (
            <NavItem
              key={item.key}
              item={item}
              active={view === item.key}
              onClick={() => onNavigate?.(item.key)}
            />
          ))}
        </div>
      </div>

      <div className="mt-auto pt-4 border-t border-black/[0.08] space-y-1">
        <NavItem
          item={{ key: "settings", icon: Settings, label: "Settings" }}
          active={view === "settings"}
          onClick={() => onNavigate?.("settings")}
        />
        <button
          type="button"
          onClick={onHelp}
          className="w-full h-9 px-3 rounded-lg flex items-center gap-2 text-sm text-[#525252] border border-transparent hover:bg-black/[0.04] hover:text-[#171717] transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
        >
          <span className="w-4 h-4 flex items-center justify-center shrink-0">
            <LifeBuoy size={16} strokeWidth={1.5} className="text-[#737373]" aria-hidden="true" />
          </span>
          <span className="flex-1 text-left truncate">Workspace guide</span>
        </button>
      </div>
    </aside>
  );
}
