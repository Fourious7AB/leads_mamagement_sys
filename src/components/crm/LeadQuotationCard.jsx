import React from "react";
import { FileText, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "./InspectorField";
import { QUOTATION_STATUSES, QUOTATION_MAP, formatCurrency } from "@/lib/crmConstants";

export default function LeadQuotationCard({ draft, set, editing }) {
  const status = QUOTATION_MAP[draft.quotation_status] || QUOTATION_STATUSES[0];

  return (
    <div className="rounded-md border border-[#E2E8F0] p-3 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium flex items-center gap-1.5">
          <FileText size={12} /> Quotation
        </span>
        {editing ? (
          <button
            type="button"
            onClick={() => set("quotation_sent", !draft.quotation_sent)}
            className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full border transition-colors ${
              draft.quotation_sent ? "bg-primary/10 border-primary/30 text-primary" : "border-[#E2E8F0] text-[#64748B]"
            }`}
          >
            {draft.quotation_sent && <Check size={12} />}
            {draft.quotation_sent ? "Sent" : "Not sent"}
          </button>
        ) : (
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${draft.quotation_sent ? "bg-primary/10 text-primary" : "bg-[#F1F5F9] text-[#64748B]"}`}>
            {draft.quotation_sent ? "Sent" : "Not sent"}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Quotation Date">
          {editing ? (
            <Input type="date" value={draft.quotation_date || ""} onChange={(e) => set("quotation_date", e.target.value)} className="h-9" />
          ) : (
            <span className="text-sm text-[#0F172A]">{draft.quotation_date || "—"}</span>
          )}
        </Field>
        <Field label="Amount">
          {editing ? (
            <Input
              type="number"
              value={draft.quotation_amount ?? ""}
              onChange={(e) => set("quotation_amount", e.target.value === "" ? 0 : Number(e.target.value))}
              className="h-9"
              placeholder="0"
            />
          ) : (
            <span className="text-sm text-[#0F172A]">{draft.quotation_amount ? formatCurrency(draft.quotation_amount) : "—"}</span>
          )}
        </Field>
      </div>

      <Field label="Quotation Status">
        {editing ? (
          <Select value={draft.quotation_status || "draft"} onValueChange={(v) => set("quotation_status", v)}>
            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              {QUOTATION_STATUSES.map((q) => (
                <SelectItem key={q.key} value={q.key}>
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: q.color }} />
                    {q.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full" style={{ backgroundColor: `${status.color}14`, color: status.color }}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: status.color }} />
            {status.label}
          </span>
        )}
      </Field>

      <Field label="Details">
        {editing ? (
          <Textarea
            value={draft.quotation_details || ""}
            onChange={(e) => set("quotation_details", e.target.value)}
            rows={3}
            placeholder="Line items, terms, validity…"
          />
        ) : (
          <p className="text-sm text-[#0F172A] whitespace-pre-wrap">{draft.quotation_details || "No quotation details."}</p>
        )}
      </Field>
    </div>
  );
}