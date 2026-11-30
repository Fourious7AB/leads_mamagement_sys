import React from "react";
import { LayoutDashboard, Users, BarChart3, Settings, CalendarClock, Handshake } from "lucide-react";

const NAV = [
  { key: "pipeline", icon: LayoutDashboard, label: "Pipeline" },
  { key: "followups", icon: CalendarClock, label: "Follow-Ups" },
  { key: "meetings", icon: Handshake, label: "Meetings" },
  { key: "leads", icon: Users, label: "Leads" },
  { key: "reports", icon: BarChart3, label: "Reports" },
  { key: "settings", icon: Settings, label: "Settings" },
];

export default function MobileNav({ view = "pipeline", onNavigate, followUpCount = 0, isAdmin = false }) {
  const items = NAV;

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E2E8F0] flex pb-[env(safe-area-inset-bottom)]">
      {items.map(({ key, icon: Icon, label }) => {
        const active = view === key;
        const badge = key === "followups" && followUpCount > 0 ? followUpCount : null;
        return (
          <button
            key={key}
            onClick={() => onNavigate?.(key)}
            className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 text-[0.6rem] leading-none font-medium transition-colors ${
              active ? "text-primary" : "text-[#64748B]"
            }`}
          >
            <Icon size={19} />
            <span className="truncate max-w-full px-0.5">{label}</span>
            {badge && (
              <span className="absolute top-1 right-1/4 min-w-[15px] h-[15px] px-1 rounded-full bg-destructive text-white text-[0.55rem] font-bold flex items-center justify-center">
                {badge > 99 ? "99+" : badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}