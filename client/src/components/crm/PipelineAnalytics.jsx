import React, { useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { STAGES, formatCurrency, formatCurrencyCompact } from "@/lib/crmConstants";
import { useIsMobile } from "@/hooks/use-mobile";

const SHORT_LABELS = {
  new: "New",
  contacted: "Contacted",
  follow_up: "Follow-up",
  quotation_sent: "Quoted",
  negotiation: "Negot.",
  won: "Won",
  completed: "Delivered",
  lost: "Lost",
};

const BAR_COLOR = {
  new: "#D4D4D8",
  contacted: "#D4D4D8",
  follow_up: "#A1A1AA",
  quotation_sent: "#047857",
  negotiation: "#047857",
  won: "#16A34A",
  completed: "#15803D",
  lost: "#E5484D",
};

const axisTick = { fontSize: 11, fill: "#737373", fontFamily: "var(--font-mono)" };

// Primary analytics moment: stage deal values in a neutral ramp with the primary accent on active closing stages.
export default function PipelineAnalytics({ leads }) {
  const isMobile = useIsMobile();

  const valueData = useMemo(
    () =>
      STAGES.map((s) => {
        const inStage = leads.filter((l) => l.stage === s.key);
        return {
          key: s.key,
          name: SHORT_LABELS[s.key] || s.label,
          fullName: s.label,
          barColor: BAR_COLOR[s.key] || "#D4D4D8",
          value: inStage.reduce((sum, l) => sum + (Number(l.value) || 0), 0),
          count: inStage.length,
        };
      }),
    [leads]
  );

  return (
    <div className="rounded-xl border border-black/[0.08] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="font-medium text-[#171717] text-base">Deal value by stage</h3>
          <p className="text-xs text-[#737373] mt-0.5">Total rupee value sitting in each pipeline stage</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#525252]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-sm bg-[#D4D4D8]" />
            Early stages
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-sm bg-[#047857]" />
            Quoted &amp; won
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-sm bg-[#E5484D]" />
            Lost
          </span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={isMobile ? 240 : 296}>
        <BarChart data={valueData} margin={{ top: 8, right: 8, left: 0, bottom: 4 }} barCategoryGap="24%">
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(23,23,23,0.06)" />
          <XAxis
            dataKey="name"
            interval={0}
            tick={isMobile ? { fontSize: 10, fill: "#737373", fontFamily: "var(--font-mono)" } : axisTick}
            angle={isMobile ? -32 : 0}
            textAnchor={isMobile ? "end" : "middle"}
            height={isMobile ? 48 : 32}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatCurrencyCompact(v)}
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            width={isMobile ? 54 : 64}
          />
          <Tooltip cursor={{ fill: "rgba(23,23,23,0.03)" }} content={<ValueTooltip />} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={44}>
            {valueData.map((d) => (
              <Cell key={d.key} fill={d.barColor} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ValueTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-black/[0.08] bg-white px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.08)] text-xs">
      <div className="font-medium text-[#171717]">{d.fullName}</div>
      <div className="font-mono text-[#171717] tabular-nums mt-0.5">{formatCurrency(d.value)}</div>
      <div className="font-mono text-[#737373] tabular-nums">
        {d.count} lead{d.count === 1 ? "" : "s"}
      </div>
    </div>
  );
}
