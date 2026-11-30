import React from "react";
import { ClipboardList, MessageSquare } from "lucide-react";
import { STAGES, formatCurrency, initials, requirementLabel } from "@/lib/crmConstants";
import LeadActions from "./LeadActions";

export default function LeadsTable({ leads, onSelect, selected }) {
  if (leads.length === 0) {
    return (
      <div className="flex-1 min-w-0 min-h-0 flex items-center justify-center rounded-md border border-dashed border-[#E2E8F0]">
        <p className="text-sm text-[#94A3B8] py-16">No leads found.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 min-w-0 min-h-0 flex flex-col">
      {/* Mobile — card list */}
      <div className="md:hidden flex-1 min-w-0 min-h-0 overflow-y-auto scrollbar-thin space-y-2">
        {leads.map((l) => {
          const stage = STAGES.find((s) => s.key === l.stage) || STAGES[0];
          const active = selected?.id === l.id;
          const reqLabel = requirementLabel(l);
          return (
            <div
              key={l.id}
              onClick={() => onSelect(l)}
              className={`bg-white border rounded-md p-3 cursor-pointer transition-colors ${
                active ? "border-primary ring-1 ring-primary" : "border-[#E2E8F0]"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
                  style={{ backgroundColor: stage.color }}
                >
                  {initials(l.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-[#0F172A] text-sm truncate">{l.name}</div>
                  <div className="text-xs text-[#64748B] truncate">{l.company || "—"}</div>
                </div>
                <span className="font-heading font-semibold text-[#0F172A] text-sm shrink-0">
                  {formatCurrency(l.value)}
                </span>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full shrink-0"
                  style={{ backgroundColor: `${stage.color}14`, color: stage.color }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
                  {stage.label}
                </span>
                <span className="text-xs text-[#64748B] truncate">{l.assigned_to || "Unassigned"}</span>
              </div>

              {(reqLabel || l.remarks) && (
                <div className="mt-2.5 space-y-2">
                  {reqLabel && (
                    <div className="flex items-start gap-1.5">
                      <ClipboardList size={12} className="shrink-0 mt-0.5 text-primary" />
                      <div className="min-w-0">
                        <div className="text-[0.6rem] uppercase tracking-wide text-[#94A3B8] font-semibold">
                          Customer Requirement
                        </div>
                        <p className="text-xs text-[#0F172A] leading-snug break-words">{reqLabel}</p>
                      </div>
                    </div>
                  )}
                  {l.remarks && (
                    <div className="flex items-start gap-1.5">
                      <MessageSquare size={12} className="shrink-0 mt-0.5 text-[#94A3B8]" />
                      <div className="min-w-0">
                        <div className="text-[0.6rem] uppercase tracking-wide text-[#94A3B8] font-semibold">
                          Last Remarks
                        </div>
                        <p className="text-xs text-[#334155] leading-snug break-words">{l.remarks}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-2.5 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                <span className="text-[0.7rem] text-[#94A3B8] truncate">
                  {l.next_follow_up ? `Follow-up ${l.next_follow_up.slice(0, 10)}` : "No follow-up scheduled"}
                </span>
                <LeadActions lead={l} variant="compact" className="shrink-0" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop — table */}
      <div className="hidden md:block flex-1 min-w-0 min-h-0 overflow-auto scrollbar-thin rounded-md border border-[#E2E8F0] bg-white">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white border-b border-[#E2E8F0] z-10">
            <tr className="text-left text-[0.7rem] uppercase tracking-wide text-[#64748B]">
              <th className="px-4 py-3 font-medium">Contact</th>
              <th className="px-4 py-3 font-medium">Stage</th>
              <th className="px-4 py-3 font-medium">Value</th>
              <th className="px-4 py-3 font-medium hidden lg:table-cell">Assigned</th>
              <th className="px-4 py-3 font-medium hidden xl:table-cell">Last Contact</th>
              <th className="px-4 py-3 font-medium">Customer Requirement</th>
              <th className="px-4 py-3 font-medium">Last Remarks</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((l) => {
              const stage = STAGES.find((s) => s.key === l.stage) || STAGES[0];
              const active = selected?.id === l.id;
              const reqLabel = requirementLabel(l);
              return (
                <tr
                  key={l.id}
                  onClick={() => onSelect(l)}
                  className={`border-b border-[#F1F5F9] cursor-pointer transition-colors ${
                    active ? "bg-primary/5" : "hover:bg-[#F8FAFC]"
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
                        style={{ backgroundColor: stage.color }}
                      >
                        {initials(l.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-[#0F172A] truncate">{l.name}</div>
                        <div className="text-xs text-[#64748B] truncate">{l.company || "—"}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full whitespace-nowrap"
                      style={{ backgroundColor: `${stage.color}14`, color: stage.color }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
                      {stage.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-heading font-semibold text-[#0F172A] whitespace-nowrap">
                    {formatCurrency(l.value)}
                  </td>
                  <td className="px-4 py-3 text-[#334155] hidden lg:table-cell">{l.assigned_to || "Unassigned"}</td>
                  <td className="px-4 py-3 text-[#64748B] hidden xl:table-cell whitespace-nowrap">
                    {l.last_contact_date || "—"}
                  </td>
                  <td className="px-4 py-3">
                    {reqLabel ? (
                      <span className="block max-w-[200px] truncate text-xs text-[#334155]" title={reqLabel}>
                        {reqLabel}
                      </span>
                    ) : (
                      <span className="text-[#94A3B8]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {l.remarks ? (
                      <span className="block max-w-[200px] truncate text-xs text-[#334155]" title={l.remarks}>
                        {l.remarks}
                      </span>
                    ) : (
                      <span className="text-[#94A3B8]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <LeadActions lead={l} variant="compact" />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}