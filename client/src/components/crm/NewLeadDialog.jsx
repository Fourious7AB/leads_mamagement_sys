import React, { useState, useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { STAGES, SOURCES, PRIORITIES, QUOTATION_STATUSES, toWorkingDayInput } from "@/lib/crmConstants";
import RepSelect from "./RepSelect";
import LeadRequirements from "./LeadRequirements";
import { phoneTail } from "@/lib/customerSearch";

const blankForm = () => ({
  name: "", company: "", email: "", phone: "", alt_phone: "", stage: "new",
  value: 0, assigned_to: "Unassigned", source: "Direct", priority: "medium",
  notes: "", next_follow_up: "", remarks: "", quotation_status: "draft",
  requirements: [],
});

export default function NewLeadDialog({ open, onClose, onCreate, reps = [], onAddRep, leads = [], onOpenExisting }) {
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(blankForm());
      setSaving(false);
    }
  }, [open]);

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const followUpLocked = ["lost", "won", "completed"].includes(form.stage);
  const phoneDigits = phoneTail(form.phone);
  const duplicate =
    phoneDigits.length >= 7
      ? leads.find((l) => phoneTail(l.phone) === phoneDigits)
      : null;

  const submit = async () => {
    if (!form.name.trim() || duplicate || saving) return;
    setSaving(true);
    try {
      const ok = await onCreate({
        ...form,
        value: Number(form.value) || 0,
        requirements: form.requirements.filter((r) => r.item?.trim() || r.note?.trim()),
      });
      if (ok !== false) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New lead</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Contact name *">
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Aarav Sharma" />
            </Field>
            <Field label="Company">
              <Input value={form.company} onChange={(e) => set("company", e.target.value)} placeholder="Apex InfraTech" />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Email">
              <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="name@company.in" />
            </Field>
            <Field label="Mobile number">
              <Input type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98765 43210" className="font-mono" />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Alternate mobile">
              <Input type="tel" value={form.alt_phone} onChange={(e) => set("alt_phone", e.target.value)} placeholder="+91 98765 43210" className="font-mono" />
            </Field>
          </div>

          {duplicate && (
            <div className="rounded-xl border border-[#D97706]/30 bg-[#FFFBEB] p-3">
              <div className="flex items-start gap-2">
                <AlertTriangle size={16} strokeWidth={1.5} className="text-[#B45309] mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#92400E]">
                    This mobile number already exists
                  </p>
                  <p className="text-xs text-[#92400E]/80 truncate">
                    {duplicate.name}
                    {duplicate.company ? ` · ${duplicate.company}` : ""}
                    {duplicate.phone ? ` · ${duplicate.phone}` : ""}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="mt-2 h-7 text-xs"
                    onClick={() => {
                      onClose();
                      onOpenExisting?.(duplicate);
                    }}
                  >
                    Open existing customer
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Deal value (₹)">
              <Input type="number" value={form.value} onChange={(e) => set("value", e.target.value)} placeholder="0" className="font-mono tabular-nums" />
            </Field>
            <Field label="Stage">
              <Select
                value={form.stage}
                onValueChange={(v) => setForm((f) => ({ ...f, stage: v, ...(["lost", "won", "completed"].includes(v) ? { next_follow_up: "" } : {}) }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STAGES.map((s) => (
                    <SelectItem key={s.key} value={s.key}>
                      <span className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: s.color }} />
                        {s.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Assigned rep">
              <RepSelect value={form.assigned_to} reps={reps} onAddRep={onAddRep} onChange={(v) => set("assigned_to", v)} />
            </Field>
            <Field label="Source">
              <Select value={form.source} onValueChange={(v) => set("source", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{SOURCES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Priority">
            <Select value={form.priority} onValueChange={(v) => set("priority", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p.key} value={p.key}>{p.label}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Next follow-up">
              <Input
                type="datetime-local"
                value={form.next_follow_up}
                onChange={(e) => set("next_follow_up", toWorkingDayInput(e.target.value))}
                disabled={followUpLocked}
                className="font-mono text-xs"
              />
              {followUpLocked && (
                <p className="text-xs text-[#DC2626] mt-1">Follow-ups are disabled for closed stages</p>
              )}
            </Field>
            <Field label="Quotation status">
              <Select value={form.quotation_status} onValueChange={(v) => set("quotation_status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {QUOTATION_STATUSES.map((q) => (
                    <SelectItem key={q.key} value={q.key}>
                      <span className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: q.color }} />
                        {q.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Remarks">
            <Textarea
              value={form.remarks}
              onChange={(e) => set("remarks", e.target.value)}
              placeholder="Context, next steps, or objections"
              rows={3}
              className="resize-none"
            />
          </Field>
          <Field label="Customer requirements">
            <LeadRequirements items={form.requirements} onChange={(v) => set("requirements", v)} />
          </Field>
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button
            type="button"
            onClick={submit}
            disabled={!form.name.trim() || !!duplicate || saving}
            title={duplicate ? "This mobile number already belongs to an existing customer" : undefined}
          >
            {saving ? "Creating" : "Create lead"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <Label className="text-xs font-medium text-[#737373] mb-1.5 block">{label}</Label>
      {children}
    </div>
  );
}
