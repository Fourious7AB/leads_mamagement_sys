import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, X, Tag } from "lucide-react";
import { Input } from "@/components/ui/input";
import { matchCustomer } from "@/lib/customerSearch";
import { STAGE_MAP } from "@/lib/crmConstants";

// Short human-friendly reference for a lead record.
export function leadRef(lead) {
  return `#${String(lead?.id || "").slice(-6).toUpperCase()}`;
}

// Customer search by mobile number, contact name, company, or requirement keywords.
// Results show the contact number, company, stage and the requirement that matched.
export default function LeadSearchBox({
  leads = [],
  value,
  onChange,
  onSelect,
  placeholder = "Search name, mobile, company or requirement…",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  const query = (value || "").trim();

  const results = useMemo(() => {
    if (!query) return [];
    return leads
      .map((lead) => {
        const match = matchCustomer(lead, query);
        return match ? { lead, ...match } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.score - b.score)
      .slice(0, 8);
  }, [leads, query]);

  useEffect(() => {
    const onDocDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, []);

  const choose = (lead) => {
    setOpen(false);
    onSelect?.(lead);
  };

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
      <Input
        value={value}
        onChange={(e) => { onChange?.(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (e.key === "Enter" && results[0]) choose(results[0].lead);
        }}
        placeholder={placeholder}
        className="pl-9 pr-9 h-9 bg-[#F8FAFC] border-[#E2E8F0]"
      />
      {value && (
        <button
          type="button"
          title="Clear"
          onClick={() => { onChange?.(""); setOpen(false); }}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A]"
        >
          <X size={15} />
        </button>
      )}

      {open && query.length > 0 && (
        <div className="absolute z-50 mt-1 left-0 right-0 max-h-[60vh] overflow-y-auto scrollbar-thin bg-white border border-[#E2E8F0] rounded-md shadow-lg">
          {results.length === 0 ? (
            <div className="px-3 py-3 text-xs text-[#64748B]">
              No customer matches “{value}”.
              <div className="text-[0.7rem] text-[#94A3B8] mt-1">
                Try a mobile number, name, company or requirement.
              </div>
            </div>
          ) : (
            results.map(({ lead: l, requirement }) => {
              const stage = STAGE_MAP[l.stage] || STAGE_MAP.new;
              const shown = requirement || (l.requirements || []).find((r) => r?.item);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => choose(l)}
                  className="w-full text-left px-3 py-2 border-b border-[#F1F5F9] last:border-0 hover:bg-[#F8FAFC] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading font-semibold text-sm text-[#0F172A] truncate">
                      {l.name || "Unnamed customer"}
                    </span>
                    <span className="shrink-0 text-[0.6rem] font-mono text-[#94A3B8]">{leadRef(l)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-xs text-[#64748B] truncate">
                      {l.phone || "No mobile"}{l.company ? ` · ${l.company}` : ""}
                    </span>
                    <span
                      className="shrink-0 inline-flex items-center gap-1 text-[0.65rem] font-medium"
                      style={{ color: stage.color }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
                      {stage.label}
                    </span>
                  </div>
                  {shown?.item && (
                    <div className="flex items-center gap-1 mt-1 text-[0.7rem] text-[#64748B]">
                      <Tag size={10} className="shrink-0" />
                      <span className="truncate">
                        {shown.item}{shown.note ? ` (${shown.note})` : ""}
                      </span>
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}