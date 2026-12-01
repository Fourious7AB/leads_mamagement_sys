import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { STAGES, QUOTATION_STATUSES, LEAD_GRADES, formatCurrency, followUpBucket, isFollowUpLocked } from "@/lib/crmConstants";
import { getLeadGradeSnapshot } from "@/lib/leadScoring";
import PipelineAnalytics from "./PipelineAnalytics";

const FUNNEL = STAGES.filter((s) => s.key !== "lost");

export default function ReportsView({ leads }) {
  const total = leads.length;
  const pipelineValue = leads.reduce((s, l) => s + (l.value || 0), 0);
  const won = leads.filter((l) => l.stage === "won").length;
  const lost = leads.filter((l) => l.stage === "lost").length;
  const closed = won + lost;
  const conversion = closed ? Math.round((won / closed) * 100) : 0;
  const avg = total ? Math.round(pipelineValue / total) : 0;

  const buckets = leads
    .filter((l) => !isFollowUpLocked(l))
    .reduce((acc, l) => {
      const b = followUpBucket(l.next_follow_up);
      acc[b] = (acc[b] || 0) + 1;
      return acc;
    }, {});

  const funnelData = useMemo(() => {
    return FUNNEL.map((s, index) => {
      const reached = leads.filter((l) => FUNNEL.findIndex((f) => f.key === l.stage) >= index).length;
      const inStage = leads.filter((l) => l.stage === s.key);
      return {
        ...s,
        count: inStage.length,
        reached,
        rate: total ? Math.round((reached / total) * 100) : 0,
        value: inStage.reduce((sum, l) => sum + (Number(l.value) || 0), 0),
      };
    });
  }, [leads, total]);

  const quoted = leads.filter((l) => l.quotation_sent);
  const byQuotation = QUOTATION_STATUSES.map((q) => ({
    ...q,
    count: quoted.filter((l) => (l.quotation_status || "draft") === q.key).length,
  }));
  const maxQuotation = Math.max(1, ...byQuotation.map((q) => q.count));

  const byGrade = useMemo(() => {
    return LEAD_GRADES.map((g) => {
      const items = leads.filter((l) => getLeadGradeSnapshot(l).grade === g.key);
      return {
        ...g,
        count: items.length,
        value: items.reduce((sum, l) => sum + (Number(l.value) || 0), 0),
        pct: total ? Math.round((items.length / total) * 100) : 0,
      };
    });
  }, [leads, total]);

  const repMap = {};
  leads.forEach((l) => {
    const key = l.assigned_to || "Unassigned";
    if (!repMap[key]) repMap[key] = { name: key, count: 0, value: 0, won: 0 };
    repMap[key].count += 1;
    repMap[key].value += l.value || 0;
    if (l.stage === "won") repMap[key].won += 1;
  });
  const byRep = Object.values(repMap).sort((a, b) => b.value - a.value);
  const maxRep = Math.max(1, ...byRep.map((r) => r.value));

  const stats = [
    { label: "Total leads", value: total, meta: `${leads.length - closed} open · ${closed} closed` },
    { label: "Pipeline value", value: formatCurrency(pipelineValue), meta: "All pipeline stages" },
    { label: "Win rate", value: `${conversion}%`, meta: closed ? `${won} won of ${closed} closed` : "No closed deals" },
    { label: "Avg deal size", value: formatCurrency(avg), meta: "Mean value per lead" },
  ];

  const followUps = [
    { label: "Overdue", value: buckets.overdue || 0, color: (buckets.overdue || 0) > 0 ? "#DC2626" : "#171717" },
    { label: "Due today", value: buckets.today || 0, color: (buckets.today || 0) > 0 ? "#B45309" : "#171717" },
    { label: "Next 7 days", value: buckets.upcoming || 0, color: "#171717" },
    { label: "Not scheduled", value: buckets.none || 0, color: "#737373" },
  ];

  return (
    <div className="space-y-4 max-w-6xl">
      <div className="bg-white border border-black/[0.08] rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-black/[0.06] overflow-hidden">
        {stats.map((s) => (
          <div key={s.label} className="px-4 py-3 min-w-0">
            <div className="text-xs text-[#737373] truncate">{s.label}</div>
            <div className="font-medium text-[#171717] text-xl lg:text-2xl mt-1 tabular-nums truncate">
              {s.value}
            </div>
            <div className="text-xs text-[#737373] mt-0.5 truncate">{s.meta}</div>
          </div>
        ))}
      </div>

      {/* Primary analytics grid: 2/3 chart + 1/3 ranked conversion ledger */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-stretch">
        <div className="xl:col-span-2">
          <PipelineAnalytics leads={leads} />
        </div>

        <div className="rounded-xl border border-black/[0.08] bg-white p-5 flex flex-col">
          <h3 className="font-medium text-[#171717] text-base">Stage progression</h3>
          <p className="text-xs text-[#737373] mt-0.5 mb-4">Share of leads reaching each stage</p>
          <div className="space-y-3 flex-1">
            {funnelData.map((s) => (
              <div key={s.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 text-[#171717] font-medium truncate">
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                    {s.label}
                  </span>
                  <span className="font-mono text-[#525252] tabular-nums shrink-0">
                    {s.reached}/{total} · {s.rate}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#F4F4F5] overflow-hidden">
                  <motion.div
                    className="h-full rounded-full origin-left"
                    style={{
                      backgroundColor: ["quotation_sent", "negotiation", "won", "completed"].includes(s.key)
                        ? "#047857"
                        : "#A3A3A3",
                    }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: s.rate / 100 }}
                    transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div>
            <h3 className="font-medium text-[#171717] text-sm">Lead temperature</h3>
            <p className="text-xs text-[#737373] mt-0.5">Automated qualification split (Hot 70–100 · Warm 40–69 · Cold 0–39)</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {byGrade.map((g) => (
            <div key={g.key} className="rounded-xl border border-black/[0.06] bg-[#FAFAFA] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717]">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: g.dot }} />
                  {g.label}
                  <span className="font-mono text-[11px] text-[#737373]">{g.range}</span>
                </span>
                <span className="font-mono text-xs text-[#525252] tabular-nums">{g.pct}%</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium text-xl tabular-nums" style={{ color: g.textColor }}>
                  {g.count}
                </span>
                <span className="font-mono text-xs text-[#525252] tabular-nums">
                  {formatCurrency(g.value)}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-black/[0.06] overflow-hidden">
                <motion.div
                  className="h-full rounded-full origin-left"
                  style={{ backgroundColor: g.dot }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: g.pct / 100 }}
                  transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-black/[0.08] bg-white p-5">
        <h3 className="font-medium text-[#171717] text-sm mb-3">Follow-up queue</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {followUps.map((f) => (
            <div key={f.label} className="rounded-lg border border-black/[0.06] bg-[#FAFAFA] px-3 py-3">
              <div className="text-xs text-[#737373]">{f.label}</div>
              <div className="font-medium text-xl mt-1 tabular-nums" style={{ color: f.color }}>
                {f.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="rounded-xl border border-black/[0.08] bg-white p-5">
          <h3 className="font-medium text-[#171717] text-base mb-1">Performance by rep</h3>
          <p className="text-xs text-[#737373] mb-4">Ranked by total assigned rupee value</p>
          {byRep.length === 0 ? (
            <p className="text-sm text-[#737373]">No assigned leads yet</p>
          ) : (
            <div className="space-y-4">
              {byRep.map((r, idx) => (
                <div key={r.name} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-[#171717] font-medium">{r.name}</span>
                    <span className="font-mono text-[#525252] text-xs tabular-nums">
                      {r.count} lead{r.count === 1 ? "" : "s"} · {r.won} won · {formatCurrency(r.value)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#F4F4F5] overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full origin-left ${idx === 0 ? "bg-primary" : "bg-[#A3A3A3]"}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: r.value / maxRep }}
                      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-black/[0.08] bg-white p-5">
          <h3 className="font-medium text-[#171717] text-base mb-1">Quotation status</h3>
          <p className="text-xs text-[#737373] mb-4 tabular-nums">
            {quoted.length} of {total} lead{total === 1 ? "" : "s"} have a quotation sent
          </p>
          <div className="space-y-4">
            {byQuotation.map((q) => (
              <div key={q.key} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2 text-[#171717] font-medium">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: q.color }} />
                    {q.label}
                  </span>
                  <span className="font-mono text-[#525252] text-xs tabular-nums">{q.count}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#F4F4F5] overflow-hidden">
                  <motion.div
                    className="h-full rounded-full origin-left"
                    style={{
                      backgroundColor:
                        q.key === "accepted"
                          ? "#16A34A"
                          : q.key === "rejected"
                          ? "#DC2626"
                          : q.key === "sent" || q.key === "viewed"
                          ? "#047857"
                          : "#A3A3A3",
                    }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: q.count / maxQuotation }}
                    transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
