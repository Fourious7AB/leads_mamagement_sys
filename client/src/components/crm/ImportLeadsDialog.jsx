import React, { useMemo, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { STAGES, toDateTimeInput } from "@/lib/crmConstants";

// Descriptions steer the extraction so common spreadsheet headers map to the right field.
const SHEET_SCHEMA = {
  type: "object",
  properties: {
    leads: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "Contact, customer or lead name" },
          company: { type: "string", description: "Company or organisation name" },
          email: { type: "string", description: "Email address" },
          phone: { type: "string", description: "Phone or mobile number" },
          stage: {
            type: "string",
            description:
              "Pipeline stage: New, Contacted, Follow-Up, Quotation Sent, Negotiation, Won, Delivered or Lost",
          },
          value: { type: "number", description: "Deal value or amount, as a number only" },
          assigned_to: { type: "string", description: "Salesperson the lead is assigned to" },
          source: {
            type: "string",
            description: "Lead source: Direct, Website, Referral, Cold Outreach, Event or LinkedIn",
          },
          priority: { type: "string", description: "Priority: low, medium or high" },
          next_follow_up: { type: "string", description: "Next follow-up date or date-time" },
          remarks: { type: "string", description: "Remarks, comments or follow-up notes" },
          notes: { type: "string", description: "General notes or description" },
        },
      },
    },
  },
  required: ["leads"],
};

const STAGE_ALIASES = {
  lead: "new",
  open: "new",
  contact: "contacted",
  "in progress": "contacted",
  working: "contacted",
  "follow up": "follow_up",
  followup: "follow_up",
  quotation: "quotation_sent",
  quote: "quotation_sent",
  quoted: "quotation_sent",
  proposal: "quotation_sent",
  negotiating: "negotiation",
  closed: "won",
  "closed won": "won",
  converted: "won",
  completed: "completed",
  "delivered project": "completed",
  delivered: "completed",
  "closed lost": "lost",
  dead: "lost",
};

function normalizeStage(value) {
  const key = String(value || "").trim().toLowerCase();
  if (!key) return "new";
  if (STAGES.some((s) => s.key === key)) return key;
  const spaced = key.replace(/[_-]+/g, " ");
  if (STAGES.some((s) => s.key === spaced)) return spaced;
  return STAGE_ALIASES[key] || STAGE_ALIASES[spaced] || "new";
}

function normalizePriority(value) {
  const key = String(value || "").trim().toLowerCase();
  if (["low", "medium", "high"].includes(key)) return key;
  if (["urgent", "hot", "critical"].includes(key)) return "high";
  if (["cold", "slow"].includes(key)) return "low";
  return "medium";
}

function normalizeValue(value) {
  if (typeof value === "number") return isNaN(value) ? 0 : value;
  const n = Number(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return isNaN(n) ? 0 : n;
}

function normalizeDate(value) {
  if (!value) return "";
  const d = new Date(value);
  return isNaN(d.getTime()) ? "" : toDateTimeInput(d);
}

function normalizeRow(row = {}) {
  return {
    name: String(row.name || "").trim(),
    company: String(row.company || "").trim(),
    email: String(row.email || "").trim(),
    phone: String(row.phone || "").trim(),
    stage: normalizeStage(row.stage),
    value: normalizeValue(row.value),
    assigned_to: String(row.assigned_to || "").trim() || "Unassigned",
    source: String(row.source || "").trim() || "Direct",
    priority: normalizePriority(row.priority),
    next_follow_up: normalizeDate(row.next_follow_up),
    remarks: String(row.remarks || "").trim(),
    notes: String(row.notes || "").trim(),
  };
}

// A lead is matched on email first, then phone — so a re-upload updates instead of duplicating.
function matchKey(lead) {
  const email = String(lead?.email || "").trim().toLowerCase();
  if (email) return `e:${email}`;
  const phone = String(lead?.phone || "").replace(/\D/g, "");
  if (phone) return `p:${phone}`;
  return "";
}

async function inChunks(items, size, run) {
  for (let i = 0; i < items.length; i += size) {
    await run(items.slice(i, i + size));
  }
}

export default function ImportLeadsDialog({ open, onClose, leads = [], onImported }) {
  const inputRef = useRef(null);
  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const existingKeys = useMemo(() => {
    const keys = new Set();
    leads.forEach((l) => {
      const k = matchKey(l);
      if (k) keys.add(k);
    });
    return keys;
  }, [leads]);

  const reset = () => {
    setRows([]);
    setFileName("");
    setError("");
    setResult(null);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const close = () => {
    reset();
    onClose();
  };

  const pickFile = async (file) => {
    if (!file) return;
    setBusy(true);
    setError("");
    setRows([]);
    setResult(null);
    setFileName(file.name);
    try {
      const uploaded = await base44.integrations.Core.UploadFile({ file });
      const extracted = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url: uploaded.file_url,
        json_schema: SHEET_SCHEMA,
      });
      if (extracted?.status !== "success") {
        throw new Error(extracted?.details || "Could not read that file.");
      }
      const raw = Array.isArray(extracted.output)
        ? extracted.output
        : extracted.output?.leads || [];
      const parsed = raw.map(normalizeRow).filter((r) => r.name);
      if (parsed.length === 0) {
        throw new Error("No rows with a contact name were found in that file.");
      }
      setRows(parsed);
    } catch (e) {
      setError(e?.message || "Could not read that file. Check the format and try again.");
      setFileName("");
    } finally {
      setBusy(false);
    }
  };

  const runImport = async () => {
    setBusy(true);
    setError("");
    try {
      const known = new Map();
      leads.forEach((l) => {
        const k = matchKey(l);
        if (k) known.set(k, l);
      });

      const creates = [];
      const updates = [];
      rows.forEach((row) => {
        const k = matchKey(row);
        const hit = k ? known.get(k) : null;
        if (hit) updates.push({ id: hit.id, ...row });
        else creates.push(row);
      });

      await inChunks(creates, 200, (batch) => base44.entities.Lead.bulkCreate(batch));
      await inChunks(updates, 200, (batch) => base44.entities.Lead.bulkUpdate(batch));

      setResult({ created: creates.length, updated: updates.length });
      setRows([]);
      onImported?.();
    } catch (e) {
      setError(e?.message || "The import failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const updateCount = rows.filter((r) => existingKeys.has(matchKey(r))).length;
  const createCount = rows.length - updateCount;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) close(); }}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import leads from Excel</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="w-full rounded-xl border border-dashed border-black/[0.14] bg-[#FAFAFA] px-4 py-6 flex flex-col items-center gap-2 text-center transition-colors duration-150 ease-unslop hover:border-primary hover:bg-primary/5 disabled:opacity-60"
          >
            {busy && !rows.length ? (
              <Loader2 size={20} strokeWidth={1.5} className="text-primary animate-spin" />
            ) : (
              <FileSpreadsheet size={20} strokeWidth={1.5} className="text-[#525252]" />
            )}
            <span className="text-sm font-medium text-[#171717]">
              {fileName || "Choose an Excel or CSV file"}
            </span>
            <span className="text-xs text-[#737373]">
              Columns like Name, Company, Email, Phone, Stage, Value, Assigned To, Next Follow-Up
            </span>
          </button>

          {rows.length > 0 && (
            <div className="rounded-xl border border-black/[0.08] overflow-hidden">
              <div className="px-3 py-2 bg-[#FAFAFA] border-b border-black/[0.08] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums">
                <span className="font-medium text-[#171717]">{rows.length} rows ready</span>
                <span className="text-primary font-medium">{createCount} new</span>
                <span className="text-[#B45309] font-medium">{updateCount} will update</span>
              </div>
              <div className="divide-y divide-black/[0.06] max-h-56 overflow-y-auto scrollbar-thin">
                {rows.slice(0, 50).map((row, i) => {
                  const isUpdate = existingKeys.has(matchKey(row));
                  return (
                    <div key={i} className="px-3 py-2 flex items-center gap-3 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-[#171717] truncate">{row.name}</div>
                        <div className="text-[#737373] truncate">
                          {[row.company, row.email || row.phone].filter(Boolean).join(" · ") || "—"}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-medium px-2 py-0.5 rounded-md border border-black/[0.06] ${
                          isUpdate ? "bg-[#FFFBEB] text-[#B45309]" : "bg-primary/10 text-primary"
                        }`}
                      >
                        {isUpdate ? "Update" : "New"}
                      </span>
                    </div>
                  );
                })}
              </div>
              {rows.length > 50 && (
                <div className="px-3 py-2 text-xs text-[#737373] border-t border-black/[0.08]">
                  Showing the first 50 of {rows.length} rows
                </div>
              )}
            </div>
          )}

          {result && (
            <div className="flex items-start gap-2 rounded-xl bg-primary/10 px-3 py-2.5 text-sm text-primary">
              <CheckCircle2 size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
              <span>
                Import complete — {result.created} lead{result.created === 1 ? "" : "s"} added,{" "}
                {result.updated} updated
              </span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-[#FEF2F2] border border-[#DC2626]/20 px-3 py-2 text-xs text-[#DC2626]">
              <AlertCircle size={14} strokeWidth={1.5} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-xs text-[#737373]">
            Existing leads are matched by email address or phone number and updated in place.
          </p>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={close}>Close</Button>
          <Button
            onClick={runImport}
            disabled={busy || rows.length === 0}
            className="gap-2"
          >
            {busy && rows.length > 0 ? <Loader2 size={15} strokeWidth={1.5} className="animate-spin" /> : <Upload size={15} strokeWidth={1.5} />}
            {rows.length > 0 ? `Import ${rows.length} lead${rows.length === 1 ? "" : "s"}` : "Import leads"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}