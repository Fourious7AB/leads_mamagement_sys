import React from "react";
import { ClipboardList, MessageSquare, Users, RotateCcw, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STAGES, formatCurrency, initials, requirementLabel, leadRef } from "@/lib/crmConstants";
import LeadActions from "./LeadActions";
import LeadScoreBadge from "./LeadScoreBadge";

export default function LeadsTable({ leads, onSelect, selected, hasFilters = false, onClearFilters, onNewLead }) {
  const inspectorOpen = Boolean(selected);

  const handleActivateKey = (lead) => (e) => {
    if (e.target !== e.currentTarget && e.target.closest("a,button,input,select,textarea")) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(lead);
    }
  };

  if (leads.length === 0) {
    return (
      <div className="flex-1 min-w-0 min-h-0 flex flex-col items-center justify-center text-center px-6 py-16 rounded-xl border border-dashed border-black/[0.12] bg-white">
        <Users size={20} strokeWidth={1.5} className="text-[#737373] mb-2" />
        <p className="font-medium text-sm text-[#171717]">
          {hasFilters ? "No leads match your filters" : "No leads yet"}
        </p>
        <p className="text-xs text-[#737373] mt-1 max-w-xs">
          {hasFilters
            ? "Adjust your search or salesperson filter to see matching leads"
            : "Create your first lead to start tracking deals in the pipeline"}
        </p>
        {hasFilters && onClearFilters ? (
          <Button variant="outline" size="sm" onClick={onClearFilters} className="mt-4 gap-2">
            <RotateCcw size={14} strokeWidth={1.5} /> Clear filters
          </Button>
        ) : onNewLead ? (
          <Button size="sm" onClick={onNewLead} className="mt-4 gap-2">
            <Plus size={14} strokeWidth={1.5} /> New lead
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex-1 min-w-0 min-h-0 flex flex-col">
      {/* Mobile card list */}
      <div className="md:hidden flex-1 min-w-0 min-h-0 overflow-y-auto scrollbar-thin space-y-2">
        {leads.map((l) => {
          const stage = STAGES.find((s) => s.key === l.stage) || STAGES[0];
          const active = selected?.id === l.id;
          const reqLabel = requirementLabel(l);
          return (
            <div
              key={l.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(l)}
              onKeyDown={handleActivateKey(l)}
              className={`bg-white border rounded-xl p-3 cursor-pointer transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 ${
                active ? "border-primary ring-1 ring-primary/30" : "border-black/[0.08]"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] border border-black/[0.06] flex items-center justify-center text-[#525252] text-xs font-medium shrink-0">
                  {initials(l.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-[#171717] text-sm truncate">{l.name}</div>
                  <div className="text-xs text-[#737373] truncate">{l.company || "—"}</div>
                </div>
                <span className="font-mono font-medium text-[#171717] text-sm tabular-nums shrink-0">
                  {formatCurrency(l.value)}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <LeadScoreBadge lead={l} compact />
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md bg-[#F4F4F5] border border-black/[0.06] shrink-0"
                    style={{ color: stage.textColor || stage.color }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
                    {stage.label}
                  </span>
                </div>
                <span className="text-xs text-[#525252] truncate">{l.assigned_to || "Unassigned"}</span>
              </div>

              {(reqLabel || l.remarks) && (
                <div className="mt-3 space-y-2">
                  {reqLabel && (
                    <div className="flex items-start gap-2">
                      <ClipboardList size={14} strokeWidth={1.5} className="shrink-0 mt-0.5 text-[#737373]" />
                      <div className="min-w-0">
                        <div className="text-xs text-[#737373]">Requirement</div>
                        <p className="text-xs text-[#171717] leading-snug break-words">{reqLabel}</p>
                      </div>
                    </div>
                  )}
                  {l.remarks && (
                    <div className="flex items-start gap-2">
                      <MessageSquare size={14} strokeWidth={1.5} className="shrink-0 mt-0.5 text-[#737373]" />
                      <div className="min-w-0">
                        <div className="text-xs text-[#737373]">Last remarks</div>
                        <p className="text-xs text-[#525252] leading-snug break-words">{l.remarks}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-3 pt-2 border-t border-black/[0.06] flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#737373] tabular-nums truncate">
                  {l.next_follow_up ? `Follow-up ${l.next_follow_up.slice(0, 10)}` : "No follow-up"}
                </span>
                <LeadActions lead={l} variant="compact" className="shrink-0" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block flex-1 min-w-0 min-h-0 overflow-auto scrollbar-thin rounded-xl border border-black/[0.08] bg-white">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[#FAFAFA] border-b border-black/[0.08] z-10">
            <tr className="text-left text-xs font-medium text-[#737373]">
              <th className="px-4 py-3 font-medium">Contact</th>
              <th className="px-3 py-3 font-medium">Grade</th>
              <th className="px-3 py-3 font-medium">Stage</th>
              <th className="px-3 py-3 font-medium text-right">Value</th>
              <th className="px-3 py-3 font-medium hidden lg:table-cell">Assigned</th>
              {!inspectorOpen && (
                <th className="px-3 py-3 font-medium hidden xl:table-cell">Last contact</th>
              )}
              {!inspectorOpen && (
                <th className="px-3 py-3 font-medium hidden xl:table-cell">Requirement</th>
              )}
              {!inspectorOpen && (
                <th className="px-3 py-3 font-medium">Last remarks</th>
              )}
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
                  tabIndex={0}
                  onClick={() => onSelect(l)}
                  onKeyDown={handleActivateKey(l)}
                  className={`border-b border-black/[0.06] last:border-0 cursor-pointer transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:bg-[#F4F4F5] ${
                    active ? "bg-primary/[0.06]" : "hover:bg-[#FAFAFA]"
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] border border-black/[0.06] flex items-center justify-center text-[#525252] text-xs font-medium shrink-0">
                        {initials(l.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[#171717] truncate">{l.name}</span>
                          <span className="font-mono text-xs text-[#737373] hidden 2xl:inline">{leadRef(l)}</span>
                        </div>
                        <div className="text-xs text-[#737373] truncate">{l.company || "—"}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <LeadScoreBadge lead={l} />
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md bg-[#F4F4F5] border border-black/[0.06]"
                      style={{ color: stage.textColor || stage.color }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
                      {stage.label}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono font-medium text-[#171717] text-right tabular-nums whitespace-nowrap">
                    {formatCurrency(l.value)}
                  </td>
                  <td className="px-3 py-3 text-[#525252] hidden lg:table-cell whitespace-nowrap">
                    {l.assigned_to || "Unassigned"}
                  </td>
                  {!inspectorOpen && (
                    <td className="px-3 py-3 font-mono text-xs text-[#737373] tabular-nums hidden xl:table-cell whitespace-nowrap">
                      {l.last_contact_date || "—"}
                    </td>
                  )}
                  {!inspectorOpen && (
                    <td className="px-3 py-3 hidden xl:table-cell">
                      {reqLabel ? (
                        <span className="block max-w-[180px] truncate text-xs text-[#525252]" title={reqLabel}>
                          {reqLabel}
                        </span>
                      ) : (
                        <span className="text-[#737373]">—</span>
                      )}
                    </td>
                  )}
                  {!inspectorOpen && (
                    <td className="px-3 py-3">
                      {l.remarks ? (
                        <span className="block max-w-[200px] truncate text-xs text-[#525252]" title={l.remarks}>
                          {l.remarks}
                        </span>
                      ) : (
                        <span className="text-[#737373]">—</span>
                      )}
                    </td>
                  )}
                  <td className="px-4 py-3 whitespace-nowrap">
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
