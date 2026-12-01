import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, X, Tag } from "lucide-react";
import { Input } from "@/components/ui/input";
import { matchCustomer } from "@/lib/customerSearch";
import { STAGE_MAP, leadRef } from "@/lib/crmConstants";

export { leadRef };

// Customer search by mobile number, contact name, company, or requirement keywords.
export default function LeadSearchBox({
  leads = [],
  value,
  onChange,
  onSelect,
  placeholder = "Search",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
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
    setActiveIndex(0);
  }, [query]);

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

  const showDropdown = open && query.length > 0;

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <Search
        size={16}
        strokeWidth={1.5}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373] pointer-events-none"
        aria-hidden="true"
      />
      <Input
        role="combobox"
        aria-label="Search leads"
        aria-expanded={showDropdown}
        aria-autocomplete="list"
        value={value}
        onChange={(e) => {
          onChange?.(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            return;
          }
          if (e.key === "ArrowDown" && results.length > 0) {
            e.preventDefault();
            setOpen(true);
            setActiveIndex((i) => (i + 1) % results.length);
            return;
          }
          if (e.key === "ArrowUp" && results.length > 0) {
            e.preventDefault();
            setOpen(true);
            setActiveIndex((i) => (i - 1 + results.length) % results.length);
            return;
          }
          if (e.key === "Enter" && showDropdown && results[activeIndex]) {
            e.preventDefault();
            choose(results[activeIndex].lead);
          }
        }}
        placeholder={placeholder}
        className={`pl-9 ${value ? "pr-9" : "pr-3"} h-9 bg-[#F4F4F5] border-black/[0.08] text-ellipsis focus-visible:bg-white`}
      />
      {value && (
        <button
          type="button"
          title="Clear search"
          aria-label="Clear search"
          onClick={() => {
            onChange?.("");
            setOpen(false);
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#737373] hover:text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
        >
          <X size={16} strokeWidth={1.5} />
        </button>
      )}

      {showDropdown && (
        <div
          role="listbox"
          className="absolute z-50 mt-1 left-0 right-0 max-h-[60vh] overflow-y-auto scrollbar-thin bg-white border border-black/[0.08] rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
        >
          {results.length === 0 ? (
            <div className="px-4 py-3 text-xs text-[#525252]">
              No matching leads for “{value}”
              <div className="text-xs text-[#737373] mt-1">
                Try a name, mobile number, company, or requirement
              </div>
            </div>
          ) : (
            results.map(({ lead: l, requirement }, idx) => {
              const stage = STAGE_MAP[l.stage] || STAGE_MAP.new;
              const shown = requirement || (l.requirements || []).find((r) => r?.item);
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={l.id}
                  type="button"
                  role="option"
                  aria-selected={isHighlighted}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => choose(l)}
                  className={`w-full text-left px-3 py-2 border-b border-black/[0.06] last:border-0 transition-colors duration-150 ease-unslop focus-visible:outline-none ${
                    isHighlighted ? "bg-[#F4F4F5]" : "hover:bg-[#FAFAFA]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-[#171717] truncate">
                      {l.name || "Unnamed customer"}
                    </span>
                    <span className="shrink-0 text-xs font-mono text-[#737373] tabular-nums">
                      {leadRef(l)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <span className="text-xs text-[#737373] truncate">
                      {l.phone || "No mobile"}
                      {l.company ? ` · ${l.company}` : ""}
                    </span>
                    <span
                      className="shrink-0 inline-flex items-center gap-1.5 text-xs font-medium"
                      style={{ color: stage.textColor || stage.color }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
                      {stage.label}
                    </span>
                  </div>
                  {shown?.item && (
                    <div className="flex items-center gap-1.5 mt-1 text-xs text-[#525252]">
                      <Tag size={12} strokeWidth={1.5} className="shrink-0 text-[#737373]" />
                      <span className="truncate">
                        {shown.item}
                        {shown.note ? ` (${shown.note})` : ""}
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
