import React, { useMemo } from "react";
import { motion } from "framer-motion";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { STAGES, formatCurrency, formatCurrencyCompact } from "@/lib/crmConstants";

const SHORT_LABELS = {
  new: "New",
  contacted: "Contacted",
  follow_up: "Follow-Up",
  quotation_sent: "Quote Sent",
  negotiation: "Negotiation",
  won: "Won",
  completed: "Completed",
  lost: "Lost",
};

// Funnel order without the Lost exit — used to see how far each lead got.
const FUNNEL = STAGES.filter((s) => s.key !== "lost");

const axisTick = { fontSize: 10, fill: "#64748B" };

// Pipeline analytics: what each stage is worth, and how leads convert through it.
export default function PipelineAnalytics({ leads }) {
  const valueData = useMemo(
    () =>
      STAGES.map((s) => {
        const inStage = leads.filter((l) => l.stage === s.key);
        return {
          name: SHORT_LABELS[s.key] || s.label,
          color: s.color,
          value: inStage.reduce((sum, l) => sum + (Number(l.value) || 0), 0),
          count: inStage.length,
        };
      }),
    [leads]
  );

  const conversionData = useMemo(() => {
    const total = leads.length;
    return FUNNEL.map((s, index) => {
      const reached = leads.filter((l) => FUNNEL.findIndex((f) => f.key === l.stage) >= index).length;
      return {
        name: SHORT_LABELS[s.key] || s.label,
        color: s.color,
        reached,
        rate: total ? Math.round((reached / total) * 100) : 0,
      };
    });
  }, [leads]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <ChartCard
        title="Total Deal Value by Stage"
        hint="Value of every lead sitting in each pipeline stage."
        delay={0}
      >
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={valueData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
            <XAxis dataKey="name" interval={0} tick={axisTick} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={(v) => formatCurrencyCompact(v)} tick={axisTick} axisLine={false} tickLine={false} width={64} />
            <Tooltip cursor={{ fill: "#F8FAFC" }} content={<ValueTooltip />} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {valueData.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Lead Conversion by Stage"
        hint="Share of all leads that reached each stage of the pipeline."
        delay={0.08}
      >
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={conversionData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
            <XAxis dataKey="name" interval={0} tick={axisTick} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={axisTick} axisLine={false} tickLine={false} width={44} />
            <Tooltip content={<ConversionTooltip />} />
            <Line
              type="monotone"
              dataKey="rate"
              stroke="#059669"
              strokeWidth={2}
              dot={{ r: 4, fill: "#059669" }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

function ChartCard({ title, hint, delay, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: "easeOut" }}
      className="rounded-md border border-[#E2E8F0] bg-white p-5"
    >
      <h3 className="font-heading font-bold text-[#0F172A]">{title}</h3>
      <p className="text-xs text-[#64748B] mt-0.5 mb-3">{hint}</p>
      {children}
    </motion.div>
  );
}

function ValueTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border border-[#E2E8F0] bg-white px-3 py-2 shadow-md text-xs">
      <div className="font-semibold text-[#0F172A]">{d.name}</div>
      <div className="text-[#64748B]">{formatCurrency(d.value)}</div>
      <div className="text-[#94A3B8]">
        {d.count} lead{d.count === 1 ? "" : "s"}
      </div>
    </div>
  );
}

function ConversionTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border border-[#E2E8F0] bg-white px-3 py-2 shadow-md text-xs">
      <div className="font-semibold text-[#0F172A]">{d.name}</div>
      <div className="text-[#64748B]">{d.rate}% conversion</div>
      <div className="text-[#94A3B8]">
        {d.reached} lead{d.reached === 1 ? "" : "s"} reached this stage
      </div>
    </div>
  );
}