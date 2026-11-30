import React from "react";
import { LayoutDashboard, Users, BarChart3, Settings, LifeBuoy, CalendarClock, Handshake } from "lucide-react";
import { Image } from "@/components/ui/image";
import { VAIS_LOGO } from "@/lib/brand";

const NAV = [
  { key: "pipeline", icon: LayoutDashboard, label: "Pipeline" },
  { key: "followups", icon: CalendarClock, label: "Follow-Ups" },
  { key: "meetings", icon: Handshake, label: "Meetings" },
  { key: "leads", icon: Users, label: "Leads" },
  { key: "reports", icon: BarChart3, label: "Reports" },
  { key: "settings", icon: Settings, label: "Settings" },
];

export default function Sidebar({ view = "pipeline", onNavigate, onHelp, followUpCount = 0, isAdmin = false }) {
  const items = NAV;

  return (
    <aside className="hidden md:flex flex-col items-center w-16 shrink-0 bg-[#0F172A] py-4 gap-1">
      <div className="w-11 h-11 rounded-lg overflow-hidden bg-white p-1 shrink-0 mb-4" title="VAIS — Connecting To Future">
        <Image src={VAIS_LOGO} alt="VAIS" fittingType="fit" className="w-full h-full" />
      </div>
      {items.map(({ key, icon: Icon, label }) => {
        const active = view === key;
        const badge = key === "followups" && followUpCount > 0 ? followUpCount : null;
        return (
          <button
            key={key}
            title={label}
            onClick={() => onNavigate?.(key)}
            className={`relative w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
              active ? "bg-white/10 text-white" : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Icon size={20} />
            {badge && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-destructive text-white text-[0.6rem] font-bold flex items-center justify-center">
                {badge > 99 ? "99+" : badge}
              </span>
            )}
          </button>
        );
      })}
      <div className="mt-auto">
        <button
          title="Help"
          onClick={onHelp}
          className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5"
        >
          <LifeBuoy size={20} />
        </button>
      </div>
    </aside>
  );
}