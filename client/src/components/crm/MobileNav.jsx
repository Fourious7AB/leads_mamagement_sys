import React from "react";
import { LayoutDashboard, Users, BarChart3, Settings, CalendarClock, Handshake } from "lucide-react";

const NAV = [
  { key: "pipeline", icon: LayoutDashboard, label: "Pipeline" },
  { key: "followups", icon: CalendarClock, label: "Follow-ups" },
  { key: "meetings", icon: Handshake, label: "Meetings" },
  { key: "leads", icon: Users, label: "Leads" },
  { key: "reports", icon: BarChart3, label: "Reports" },
  { key: "settings", icon: Settings, label: "Settings" },
];

export default function MobileNav({ view = "pipeline", onNavigate, followUpCount = 0 }) {
  return (
    <nav
      aria-label="Primary navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-black/[0.08] flex pb-[env(safe-area-inset-bottom)]"
    >
      {NAV.map(({ key, icon: Icon, label }) => {
        const active = view === key;
        const badge = key === "followups" && followUpCount > 0 ? followUpCount : null;
        return (
          <button
            key={key}
            type="button"
            aria-current={active ? "page" : undefined}
            aria-label={badge ? `${label} (${badge} due)` : label}
            onClick={() => onNavigate?.(key)}
            className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-1 py-2 text-[11px] leading-none transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/25 ${
              active ? "text-primary font-medium" : "text-[#737373] font-normal"
            }`}
          >
            <span className="relative">
              <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
              {badge ? (
                <span className="absolute -top-1 -right-2 font-mono text-[11px] leading-none text-[#DC2626] tabular-nums">
                  {badge > 9 ? "9+" : badge}
                </span>
              ) : null}
            </span>
            <span className="truncate max-w-full px-1">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
