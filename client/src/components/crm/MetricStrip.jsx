import React from "react";
import { formatCurrency, followUpBucket, isFollowUpLocked } from "@/lib/crmConstants";

export default function MetricStrip({ leads }) {
  const pipelineValue = leads.reduce((sum, l) => sum + (Number(l.value) || 0), 0);
  const active = leads.filter((l) => !["won", "completed", "lost"].includes(l.stage));
  const won = leads.filter((l) => l.stage === "won").length;
  const lost = leads.filter((l) => l.stage === "lost").length;
  const closed = won + lost;
  const winRate = closed ? Math.round((won / closed) * 100) : 0;
  const avgValue = leads.length ? Math.round(pipelineValue / leads.length) : 0;
  const quotedCount = leads.filter((l) => l.quotation_sent).length;

  let overdueCount = 0;
  let todayCount = 0;
  leads.forEach((l) => {
    if (isFollowUpLocked(l)) return;
    const b = followUpBucket(l.next_follow_up);
    if (b === "overdue") overdueCount += 1;
    else if (b === "today") todayCount += 1;
  });
  const dueFollowUps = overdueCount + todayCount;

  const metrics = [
    {
      label: "Pipeline value",
      value: formatCurrency(pipelineValue),
      meta: leads.length ? `Avg ${formatCurrency(avgValue)} per lead` : "No deals yet",
      valueClass: "text-[#171717]",
    },
    {
      label: "Total leads",
      value: leads.length,
      meta: `${active.length} active · ${leads.length - active.length} closed`,
      valueClass: "text-[#171717]",
    },
    {
      label: "Active deals",
      value: active.length,
      meta: `${quotedCount} quotation${quotedCount === 1 ? "" : "s"} sent`,
      valueClass: "text-[#171717]",
    },
    {
      label: "Follow-ups due",
      value: dueFollowUps,
      meta: dueFollowUps ? `${overdueCount} overdue · ${todayCount} today` : "All caught up",
      valueClass: overdueCount > 0 ? "text-[#DC2626]" : "text-[#171717]",
    },
    {
      label: "Win rate",
      value: `${winRate}%`,
      meta: closed ? `${won} won of ${closed} closed` : "No closed deals yet",
      valueClass: winRate > 0 ? "text-primary" : "text-[#171717]",
    },
  ];

  return (
    <div className="bg-white border border-black/[0.08] rounded-xl grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-black/[0.06] overflow-hidden">
      {metrics.map(({ label, value, meta, valueClass }, index) => (
        <div
          key={label}
          className={`px-4 py-3 min-w-0 ${index === 0 ? "col-span-2 md:col-span-1" : ""}`}
        >
          <div className="text-xs text-[#737373] truncate">{label}</div>
          <div className={`text-xl lg:text-2xl font-medium leading-tight tabular-nums mt-1 truncate ${valueClass}`}>
            {value}
          </div>
          <div className="text-xs text-[#737373] mt-0.5 truncate tabular-nums">{meta}</div>
        </div>
      ))}
    </div>
  );
}
