import React from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Repeatable list of what the customer needs — one line per requirement.
export default function LeadRequirements({ items = [], onChange, editable = true }) {
  const list = Array.isArray(items) ? items : [];

  const update = (index, field, value) =>
    onChange(list.map((row, i) => (i === index ? { ...row, [field]: value } : row)));

  if (!editable) {
    if (!list.length) return <p className="text-sm text-[#737373]">No requirements captured</p>;
    return (
      <ul className="space-y-2">
        {list.map((row, i) => (
          <li key={i} className="rounded-xl border border-black/[0.08] p-3 bg-white">
            <div className="text-sm font-medium text-[#171717]">{row.item || "—"}</div>
            {row.note && <div className="text-xs text-[#737373] mt-0.5">{row.note}</div>}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="space-y-2">
      {list.map((row, i) => (
        <div key={i} className="rounded-xl border border-black/[0.08] p-3 space-y-2 bg-[#FAFAFA]">
          <div className="flex items-center gap-2">
            <Input
              value={row.item || ""}
              onChange={(e) => update(i, "item", e.target.value)}
              placeholder="Requirement"
              className="h-9 flex-1"
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              title="Remove requirement"
              className="h-9 w-9 shrink-0 text-[#737373] hover:text-destructive"
              onClick={() => onChange(list.filter((_, index) => index !== i))}
            >
              <X size={16} strokeWidth={1.5} />
            </Button>
          </div>
          <Input
            value={row.note || ""}
            onChange={(e) => update(i, "note", e.target.value)}
            placeholder="Note (optional)"
            className="h-9"
          />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full gap-2"
        onClick={() => onChange([...list, { item: "", note: "" }])}
      >
        <Plus size={14} strokeWidth={1.5} /> Add requirement
      </Button>
    </div>
  );
}
