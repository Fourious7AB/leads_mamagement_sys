import React, { useState, useEffect, useMemo, useRef, useId } from "react";
import { AlertTriangle, User, Briefcase, FileText, SlidersHorizontal, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { STAGES, SOURCES, QUOTATION_STATUSES, toWorkingDayInput } from "@/lib/crmConstants";
import { DEFAULT_LEAD_SCORING, calculateLeadScore } from "@/lib/leadScoring";
import { phoneTail } from "@/lib/customerSearch";
import RepSelect from "./RepSelect";
import LeadRequirements from "./LeadRequirements";
import LeadScoreBadge from "./LeadScoreBadge";
import LeadScoreMeter from "./LeadScoreMeter";
import LeadScoringQuestionnaire from "./LeadScoringQuestionnaire";

const blankForm = () => ({
  name: "",
  company: "",
  email: "",
  phone: "",
  alt_phone: "",
  stage: "new",
  value: "",
  assigned_to: "Unassigned",
  source: "Direct",
  notes: "",
  next_follow_up: "",
  remarks: "",
  quotation_status: "draft",
  requirements: [],
  lead_scoring: { ...DEFAULT_LEAD_SCORING },
});

export default function NewLeadDialog({
  open,
  onClose,
  onCreate,
  reps = [],
  onAddRep,
  leads = [],
  onOpenExisting,
}) {
  const uid = useId();
  const nameRef = useRef(null);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [nameEdited, setNameEdited] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const [nameError, setNameError] = useState("");

  useEffect(() => {
    if (open) {
      setForm(blankForm());
      setSaving(false);
      setNameEdited(false);
      setNameTouched(false);
      setNameError("");
    }
  }, [open]);

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const followUpLocked = ["lost", "won", "completed"].includes(form.stage);
  const phoneDigits = phoneTail(form.phone);
  const duplicate =
    phoneDigits.length >= 7
      ? leads.find((l) => phoneTail(l.phone) === phoneDigits)
      : null;

  const scoreResult = useMemo(
    () => calculateLeadScore(form.lead_scoring),
    [form.lead_scoring]
  );

  const handleNameChange = (value) => {
    setNameEdited(true);
    set("name", value);
    if (nameError && value.trim()) {
      setNameError("");
    }
  };

  const handleNameBlur = () => {
    if (!nameEdited) return;
    setNameTouched(true);
    if (!form.name.trim()) {
      setNameError("Enter a contact name to create this lead");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || duplicate) return;
    if (!form.name.trim()) {
      setNameTouched(true);
      setNameError("Enter a contact name to create this lead");
      nameRef.current?.focus();
      return;
    }

    setSaving(true);
    try {
      const ok = await onCreate({
        name: form.name.trim(),
        company: form.company.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        alt_phone: form.alt_phone.trim(),
        stage: form.stage,
        value: Number(form.value) || 0,
        assigned_to: form.assigned_to,
        source: form.source,
        notes: form.notes,
        next_follow_up: followUpLocked ? "" : form.next_follow_up,
        remarks: form.remarks.trim(),
        quotation_status: form.quotation_status,
        requirements: form.requirements.filter((r) => r.item?.trim() || r.note?.trim()),
        lead_scoring: form.lead_scoring,
      });
      if (ok !== false) onClose();
    } finally {
      setSaving(false);
    }
  };

  const nameId = `${uid}-name`;
  const nameErrId = `${uid}-name-error`;
  const companyId = `${uid}-company`;
  const phoneId = `${uid}-phone`;
  const altPhoneId = `${uid}-alt-phone`;
  const emailId = `${uid}-email`;
  const valueId = `${uid}-value`;
  const followUpId = `${uid}-follow-up`;
  const remarksId = `${uid}-remarks`;

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen && !saving) onClose(); }}>
      <DialogContent className="sm:max-w-[960px] p-0 gap-0 overflow-hidden flex flex-col h-[min(860px,92dvh)] max-h-[92dvh]">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col min-h-0 flex-1 overflow-hidden">
          {/* Sticky Header */}
          <DialogHeader className="px-6 py-4 pr-12 border-b border-black/[0.08] bg-white shrink-0 space-y-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-left min-w-0">
                <DialogTitle className="text-base sm:text-lg font-medium text-[#171717]">
                  Create new lead
                </DialogTitle>
                <DialogDescription className="text-xs text-[#737373] mt-0.5">
                  Capture contact details and score buying intent to classify Hot, Warm, or Cold
                </DialogDescription>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <LeadScoreBadge grade={scoreResult.grade} score={scoreResult.score} />
              </div>
            </div>
          </DialogHeader>

          {/* Responsive Two-Column Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Left Column: Lead & Deal Details */}
            <div className="lg:col-span-7 lg:overflow-y-auto scrollbar-thin px-6 py-5 space-y-6 bg-white">
              {/* Section 1: Contact Details */}
              <section aria-labelledby={`${uid}-sec-contact`} className="space-y-3">
                <SectionHeading id={`${uid}-sec-contact`} icon={User} title="Contact details" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field
                    htmlFor={nameId}
                    label="Contact name"
                    required
                    error={nameTouched ? nameError : ""}
                    errorId={nameErrId}
                  >
                    <Input
                      ref={nameRef}
                      id={nameId}
                      name="name"
                      required
                      autoFocus
                      autoComplete="name"
                      enterKeyHint="next"
                      value={form.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      onBlur={handleNameBlur}
                      aria-invalid={Boolean(nameTouched && nameError)}
                      aria-describedby={nameTouched && nameError ? nameErrId : undefined}
                      placeholder="Aarav Sharma"
                      className={nameTouched && nameError ? "border-[#DC2626] focus-visible:ring-[#DC2626]/25" : ""}
                    />
                  </Field>
                  <Field htmlFor={companyId} label="Company">
                    <Input
                      id={companyId}
                      name="company"
                      autoComplete="organization"
                      enterKeyHint="next"
                      value={form.company}
                      onChange={(e) => set("company", e.target.value)}
                      placeholder="Apex InfraTech"
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field htmlFor={phoneId} label="Mobile number">
                    <Input
                      id={phoneId}
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      enterKeyHint="next"
                      value={form.phone}
                      onChange={(e) => set("phone", e.target.value)}
                      placeholder="+91 98765 43210"
                      className="font-mono"
                    />
                  </Field>
                  <Field htmlFor={altPhoneId} label="Alternate mobile">
                    <Input
                      id={altPhoneId}
                      name="alt_phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      enterKeyHint="next"
                      value={form.alt_phone}
                      onChange={(e) => set("alt_phone", e.target.value)}
                      placeholder="+91 98765 43210"
                      className="font-mono"
                    />
                  </Field>
                </div>

                {duplicate && (
                  <div className="rounded-xl border border-[#D97706]/30 bg-[#FFFBEB] p-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle size={16} strokeWidth={1.5} className="text-[#B45309] mt-0.5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#92400E]">
                          This mobile number already exists
                        </p>
                        <p className="text-xs text-[#92400E]/80 truncate mt-0.5">
                          {duplicate.name}
                          {duplicate.company ? ` · ${duplicate.company}` : ""}
                          {duplicate.phone ? ` · ${duplicate.phone}` : ""}
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="mt-2 h-7 text-xs bg-white"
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

                <Field htmlFor={emailId} label="Email">
                  <Input
                    id={emailId}
                    name="email"
                    type="email"
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                    placeholder="name@company.in"
                  />
                </Field>
              </section>

              {/* Section 2: Deal & Pipeline */}
              <section aria-labelledby={`${uid}-sec-deal`} className="space-y-3 pt-5 border-t border-black/[0.06]">
                <SectionHeading id={`${uid}-sec-deal`} icon={Briefcase} title="Deal & pipeline" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field htmlFor={valueId} label="Deal value (₹)">
                    <div className="relative">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-[#737373]"
                      >
                        ₹
                      </span>
                      <Input
                        id={valueId}
                        name="value"
                        type="text"
                        inputMode="decimal"
                        value={form.value}
                        onChange={(e) => {
                          const cleaned = e.target.value.replace(/[^0-9.]/g, "");
                          set("value", cleaned);
                        }}
                        placeholder="0"
                        className="pl-7 font-mono tabular-nums"
                      />
                    </div>
                  </Field>
                  <Field label="Stage">
                    <Select
                      value={form.stage}
                      onValueChange={(v) =>
                        setForm((f) => ({
                          ...f,
                          stage: v,
                          ...(["lost", "won", "completed"].includes(v) ? { next_follow_up: "" } : {}),
                        }))
                      }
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
                    <RepSelect
                      value={form.assigned_to}
                      reps={reps}
                      onAddRep={onAddRep}
                      onChange={(v) => set("assigned_to", v)}
                    />
                  </Field>
                  <Field label="Source">
                    <Select value={form.source} onValueChange={(v) => set("source", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {SOURCES.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field htmlFor={followUpId} label="Next follow-up">
                    <Input
                      id={followUpId}
                      name="next_follow_up"
                      type="datetime-local"
                      value={form.next_follow_up}
                      onChange={(e) => set("next_follow_up", toWorkingDayInput(e.target.value))}
                      disabled={followUpLocked}
                      className="font-mono text-xs"
                    />
                    {followUpLocked && (
                      <p className="text-xs text-[#DC2626] mt-1">
                        Follow-ups are disabled for closed stages
                      </p>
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
              </section>

              {/* Section 3: Remarks & Requirements */}
              <section aria-labelledby={`${uid}-sec-notes`} className="space-y-3 pt-5 border-t border-black/[0.06]">
                <SectionHeading id={`${uid}-sec-notes`} icon={FileText} title="Remarks & requirements" />
                <Field htmlFor={remarksId} label="Remarks">
                  <Textarea
                    id={remarksId}
                    name="remarks"
                    value={form.remarks}
                    onChange={(e) => set("remarks", e.target.value)}
                    placeholder="Context, next steps, or client objections"
                    rows={3}
                    className="resize-y"
                  />
                </Field>
                <Field label="Customer requirements">
                  <LeadRequirements
                    items={form.requirements}
                    onChange={(v) => set("requirements", v)}
                  />
                </Field>
              </section>
            </div>

            {/* Right Column: Live Qualification & Scoring Panel */}
            <div className="lg:col-span-5 lg:overflow-y-auto scrollbar-thin px-6 py-5 space-y-5 bg-[#FAFAFA] border-t lg:border-t-0 lg:border-l border-black/[0.08]">
              <SectionHeading
                id={`${uid}-sec-score`}
                icon={SlidersHorizontal}
                title="Lead qualification & scoring"
              />

              <LeadScoreMeter result={scoreResult} />

              <LeadScoringQuestionnaire
                value={form.lead_scoring}
                onChange={(next) => set("lead_scoring", next)}
              />
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="px-6 py-3.5 border-t border-black/[0.08] bg-white shrink-0 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
            <div
              role="status"
              aria-live="polite"
              className="flex items-center justify-center sm:justify-start gap-2 text-xs text-[#525252]"
            >
              <LeadScoreBadge grade={scoreResult.grade} score={scoreResult.score} compact />
              <span className="tabular-nums">
                Classified as <span className="font-medium text-[#171717]">{scoreResult.gradeInfo.label}</span> ({scoreResult.score} / 100)
              </span>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!!duplicate || saving}
                title={duplicate ? "This mobile number already belongs to an existing customer" : undefined}
              >
                {saving ? "Creating" : "Create lead"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SectionHeading({ id, icon: Icon, title }) {
  return (
    <div className="flex items-center gap-2">
      <Icon size={15} strokeWidth={1.5} className="text-[#737373] shrink-0" aria-hidden="true" />
      <h3 id={id} className="text-sm font-medium text-[#171717]">
        {title}
      </h3>
    </div>
  );
}

function Field({ htmlFor, label, required = false, error = "", errorId, children }) {
  return (
    <div>
      <Label htmlFor={htmlFor} className="text-xs font-medium text-[#525252] mb-1.5 block">
        {label}
        {required && (
          <span className="text-[#DC2626] ml-0.5" aria-hidden="true">
            *
          </span>
        )}
      </Label>
      {children}
      {error && (
        <p id={errorId} role="alert" className="mt-1 flex items-center gap-1 text-xs text-[#DC2626]">
          <AlertCircle size={12} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
