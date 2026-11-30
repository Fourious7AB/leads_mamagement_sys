import React from "react";
import { motion } from "framer-motion";
import { STAGES, QUOTATION_STATUSES, formatCurrency, followUpBucket, isFollowUpLocked } from "@/lib/crmConstants";
import PipelineAnalytics from "./PipelineAnalytics";

export default function ReportsView({ leads }) {
  const total = leads.length;
  const pipelineValue = leads.reduce((s, l) => s + (l.value || 0), 0);
  const won = leads.filter((l) => l.stage === "won").length;
  const lost = leads.filter((l) => l.stage === "lost").length;
  const conversion = won + lost ? Math.round((won / (won + lost)) * 100) : 0;
  const avg = total ? pipelineValue / total : 0;

  // Lost leads are excluded from follow-up reporting.
  const buckets = leads.filter((l) => !isFollowUpLocked(l)).reduce((acc, l) => {
    const b = followUpBucket(l.next_follow_up);
    acc[b] = (acc[b] || 0) + 1;
    return acc;
  }, {});

  const byStage = STAGES.map((s) => {
    const items = leads.filter((l) => l.stage === s.key);
    return { ...s, count: items.length, value: items.reduce((sum, l) => sum + (l.value || 0), 0) };
  });
  const maxStage = Math.max(1, ...byStage.map((s) => s.value));

  const quoted = leads.filter((l) => l.quotation_sent);
  const byQuotation = QUOTATION_STATUSES.map((q) => ({
    ...q,
    count: quoted.filter((l) => (l.quotation_status || "draft") === q.key).length,
  }));
  const maxQuotation = Math.max(1, ...byQuotation.map((q) => q.count));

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

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Total Leads" value={total} />
        <Stat label="Pipeline Value" value={formatCurrency(pipelineValue)} />
        <Stat label="Conversion Rate" value={`${conversion}%`} />
        <Stat label="Avg Deal Size" value={formatCurrency(avg)} />
      </div>

      <PipelineAnalytics leads={leads} />

      <Card title="Follow-Ups">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Mini label="Overdue" value={buckets.overdue || 0} color="#EF4444" />
          <Mini label="Due Today" value={buckets.today || 0} color="#F59E0B" />
          <Mini label="Next 7 Days" value={buckets.upcoming || 0} color="#3B82F6" />
          <Mini label="Not Scheduled" value={buckets.none || 0} color="#94A3B8" />
        </div>
      </Card>

      <Card title="Pipeline by Stage">
        {byStage.map((s) => (
          <div key={s.key} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-[#0F172A] font-medium">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                {s.label}
              </span>
              <span className="text-[#64748B] text-xs">{s.count} leads · {formatCurrency(s.value)}</span>
            </div>
            <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: s.color }}
                initial={{ width: 0 }}
                animate={{ width: `${(s.value / maxStage) * 100}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            </div>
          </div>
        ))}
      </Card>

      <Card title="Quotation Status">
        <p className="text-xs text-[#64748B] -mt-2">{quoted.length} of {total} leads have a quotation sent.</p>
        {byQuotation.map((q) => (
          <div key={q.key} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-[#0F172A] font-medium">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: q.color }} />
                {q.label}
              </span>
              <span className="text-[#64748B] text-xs">{q.count}</span>
            </div>
            <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: q.color }}
                initial={{ width: 0 }}
                animate={{ width: `${(q.count / maxQuotation) * 100}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            </div>
          </div>
        ))}
      </Card>

      <Card title="Performance by Rep">
        {byRep.length === 0 && <p className="text-sm text-[#94A3B8]">No assigned leads yet.</p>}
        {byRep.map((r) => (
          <div key={r.name} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#0F172A] font-medium">{r.name}</span>
              <span className="text-[#64748B] text-xs">{r.count} leads · {r.won} won · {formatCurrency(r.value)}</span>
            </div>
            <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-primary"
                initial={{ width: 0 }}
                animate={{ width: `${(r.value / maxRep) * 100}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="rounded-md border border-[#E2E8F0] bg-white p-4"
    >
      <div className="text-[0.7rem] uppercase tracking-wide text-[#64748B] font-medium">{label}</div>
      <div className="font-heading font-bold text-[#0F172A] text-xl mt-1">{value}</div>
    </motion.div>
  );
}

function Mini({ label, value, color }) {
  return (
    <div className="rounded-md border border-[#E2E8F0] p-3">
      <div className="text-[0.7rem] uppercase tracking-wide font-medium" style={{ color }}>{label}</div>
      <div className="font-heading font-bold text-[#0F172A] text-xl mt-0.5">{value}</div>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="rounded-md border border-[#E2E8F0] bg-white p-5">
      <h3 className="font-heading font-bold text-[#0F172A] mb-4">{title}</h3>
      <div className="space-y-4">{children}</div>
    </div>
  );
}