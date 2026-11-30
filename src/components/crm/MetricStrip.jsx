import React from "react";
import { motion } from "framer-motion";
import { TrendingUp, Users, Target, BellRing, Layers } from "lucide-react";
import { formatCurrency, followUpBucket, isFollowUpLocked } from "@/lib/crmConstants";

export default function MetricStrip({ leads }) {
  const pipelineValue = leads.reduce((sum, l) => sum + (Number(l.value) || 0), 0);
  const active = leads.filter((l) => !["won", "completed", "lost"].includes(l.stage));
  const won = leads.filter((l) => l.stage === "won").length;
  const lost = leads.filter((l) => l.stage === "lost").length;
  const winRate = won + lost ? Math.round((won / (won + lost)) * 100) : 0;
  // Lost leads are never due a follow-up.
  const dueFollowUps = leads.filter((l) => !isFollowUpLocked(l) && ["overdue", "today"].includes(followUpBucket(l.next_follow_up))).length;

  const metrics = [
    { label: "Pipeline Value", value: formatCurrency(pipelineValue), icon: TrendingUp, accent: "#059669" },
    { label: "Total Leads", value: leads.length, icon: Layers, accent: "#0EA5E9" },
    { label: "Active Leads", value: active.length, icon: Users, accent: "#3B82F6" },
    { label: "Follow-Ups Due", value: dueFollowUps, icon: BellRing, accent: "#EF4444" },
    { label: "Win Rate", value: `${winRate}%`, icon: Target, accent: "#8B5CF6" },
  ];

  return (
    <div className="flex gap-3 overflow-x-auto scrollbar-thin -mx-4 px-4 pb-1 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible lg:grid-cols-5">
      {metrics.map(({ label, value, icon: Icon, accent }, index) => (
        <motion.div
          key={label}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: index * 0.06, ease: "easeOut" }}
          whileHover={{ y: -2 }}
          className="bg-white border border-[#E2E8F0] rounded-md p-3 md:p-4 flex items-center gap-3 transition-shadow hover:shadow-md shrink-0 min-w-[150px] md:min-w-0"
        >
          <div className="w-9 h-9 md:w-10 md:h-10 rounded-md flex items-center justify-center shrink-0" style={{ backgroundColor: `${accent}14`, color: accent }}>
            <Icon size={18} />
          </div>
          <div className="min-w-0">
            <div className="text-[0.7rem] tracking-wide text-[#64748B] font-medium uppercase truncate">{label}</div>
            <div className="font-heading font-bold text-[#0F172A] text-base md:text-2xl leading-tight whitespace-nowrap">{value}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}