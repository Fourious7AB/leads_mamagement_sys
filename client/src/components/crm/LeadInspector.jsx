import React, { useState, useRef, useMemo, useCallback } from "react";
import { X, Building2, Mail, Phone, Calendar, Trash2, Save, SlidersHorizontal, ChevronDown, ChevronUp } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { STAGES, STAGE_MAP, SOURCES, formatCurrency, initials, isFollowUpLocked, hidesFollowUpDate, leadRef } from "@/lib/crmConstants";
import { calculateLeadScore, getLeadGradeSnapshot, normalizeLeadScoring } from "@/lib/leadScoring";
import { logActivity } from "@/lib/communication";
import RepSelect from "./RepSelect";
import ContactTimeline from "./ContactTimeline";
import Field from "./InspectorField";
import LeadScheduleCard from "./LeadScheduleCard";
import LeadQuotationCard from "./LeadQuotationCard";
import LeadMeetingsSection from "./LeadMeetingsSection";
import LeadActions from "./LeadActions";
import LeadRequirements from "./LeadRequirements";
import LeadScoreMeter from "./LeadScoreMeter";
import LeadScoringQuestionnaire from "./LeadScoringQuestionnaire";
import CompleteFollowUpDialog from "./CompleteFollowUpDialog";
import QuickMobileEdit from "./QuickMobileEdit";
import useCurrentUser from "@/hooks/useCurrentUser";

export default function LeadInspector({
  lead,
  onUpdate,
  onAssign,
  onAddRep,
  onDelete,
  onClose,
  onFollowUpComplete,
  reps = [],
  canDelete = true,
}) {
  const [draft, setDraft] = useState(lead);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [tab, setTab] = useState("details");
  const [activityKey, setActivityKey] = useState(0);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [scoringOpen, setScoringOpen] = useState(false);
  const [savingScore, setSavingScore] = useState(false);
  const scheduleRef = useRef(null);
  const quotationRef = useRef(null);
  const { user, isAdmin } = useCurrentUser();

  React.useEffect(() => {
    setDraft(lead);
    setEditing(false);
    setScoringOpen(false);
    setConfirmDeleteOpen(false);
    setTab("details");
  }, [lead?.id]);

  React.useEffect(() => {
    if (!editing && !scoringOpen && lead) setDraft(lead);
  }, [lead, editing, scoringOpen]);

  const refreshLeadFromServer = useCallback(async () => {
    if (!lead?.id) return;
    try {
      const fresh = await base44.entities.Lead.get(lead.id);
      if (fresh) {
        if (!editing && !scoringOpen) setDraft(fresh);
        onFollowUpComplete?.(fresh);
      }
    } catch {
      // ignore — websocket will still sync
    }
  }, [lead?.id, editing, scoringOpen, onFollowUpComplete]);

  const isScoreFrozen = hidesFollowUpDate(draft);
  const scoreResult = useMemo(
    () =>
      calculateLeadScore(draft?.lead_scoring, {
        inactivityPenalty: isScoreFrozen ? 0 : Number(draft?.inactivity_penalty) || 0,
      }),
    [draft?.lead_scoring, draft?.inactivity_penalty, isScoreFrozen]
  );

  const saveScoreOnly = async () => {
    if (savingScore || !draft) return;
    setSavingScore(true);
    try {
      const ok = await onUpdate({
        ...lead,
        lead_scoring: normalizeLeadScoring(draft.lead_scoring),
      });
      if (ok !== false) {
        setScoringOpen(false);
      }
    } finally {
      setSavingScore(false);
    }
  };

  const savedGrade = lead ? getLeadGradeSnapshot(lead).grade : null;
  const canDeleteLead = Boolean(canDelete && savedGrade === "cold");

  React.useEffect(() => {
    if (!canDeleteLead && confirmDeleteOpen) {
      setConfirmDeleteOpen(false);
    }
  }, [canDeleteLead, confirmDeleteOpen]);

  React.useEffect(() => {
    if (!lead || editing || confirmDeleteOpen || !onClose) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lead, editing, confirmDeleteOpen, onClose]);

  if (!lead || !draft) {
    return (
      <div className="hidden lg:flex flex-col items-center justify-center h-full text-center px-6 text-[#737373] bg-white border-l border-black/[0.08]">
        <div className="w-12 h-12 rounded-xl bg-[#F4F4F5] flex items-center justify-center mb-3 text-[#737373]">
          <Mail size={18} strokeWidth={1.5} />
        </div>
        <p className="font-medium text-[#171717] text-sm">No lead selected</p>
        <p className="text-xs text-[#737373] mt-1">Select a lead from the pipeline to view and edit details</p>
      </div>
    );
  }

  const stage = STAGES.find((s) => s.key === draft.stage) || STAGES[0];
  const canEditMobile = isAdmin || (!!user?.full_name && lead.assigned_to === user.full_name);
  const followUpLocked = isFollowUpLocked(draft);

  const mobileSaved = (updated) => {
    setDraft(updated);
    setActivityKey((k) => k + 1);
    onFollowUpComplete?.(updated);
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const ok = await onUpdate(hidesFollowUpDate(draft) ? { ...draft, next_follow_up: "" } : draft);
      if (ok !== false) {
        if (lead.stage && draft.stage !== lead.stage) {
          logActivity({
            lead,
            type: "note",
            summary: `Stage changed from ${STAGE_MAP[lead.stage]?.label || lead.stage} to ${STAGE_MAP[draft.stage]?.label || draft.stage}`,
          })
            .then(() => setActivityKey((k) => k + 1))
            .catch(() => {});
        }
        setEditing(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (deleting || !canDeleteLead) return;
    setDeleting(true);
    try {
      await onDelete(lead);
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const followUpDone = (updated) => {
    setCompleteOpen(false);
    setDraft(updated);
    setActivityKey((k) => k + 1);
    onFollowUpComplete?.(updated);
  };

  const set = (field, value) => setDraft((d) => ({ ...d, [field]: value }));

  const jumpTo = (ref) => {
    setTab("details");
    setEditing(true);
    requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white border-l border-black/[0.08]">
      <div className="px-4 py-3 border-b border-black/[0.08] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#F4F4F5] border border-black/[0.06] flex items-center justify-center text-[#525252] text-sm font-medium shrink-0">
            {initials(draft.name)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-medium text-[#171717] text-sm truncate">{draft.name}</span>
              <span className="font-mono text-xs text-[#737373] shrink-0">{leadRef(draft)}</span>
            </div>
            <div className="text-xs text-[#737373] truncate">{draft.company || "No company"}</div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {editing ? (
            <>
              <Button
                size="sm"
                variant="ghost"
                disabled={saving}
                onClick={() => {
                  setDraft(lead);
                  setEditing(false);
                }}
              >
                Cancel
              </Button>
              <Button size="sm" disabled={saving} onClick={save} className="gap-1.5">
                <Save size={14} strokeWidth={1.5} /> {saving ? "Saving" : "Save"}
              </Button>
            </>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>Edit</Button>
          )}
          {onClose && (
            <Button size="icon" variant="ghost" title="Close inspector" aria-label="Close inspector" onClick={onClose}>
              <X size={16} strokeWidth={1.5} />
            </Button>
          )}
        </div>
      </div>

      <div role="tablist" aria-label="Lead sections" className="px-4 flex shrink-0 border-b border-black/[0.08]">
        <TabBtn active={tab === "details"} onClick={() => setTab("details")}>Details</TabBtn>
        <TabBtn active={tab === "activity"} onClick={() => setTab("activity")}>Activity</TabBtn>
      </div>

      <div className="px-4 pt-4 shrink-0">
        <LeadActions
          lead={draft}
          onFollowUp={followUpLocked ? undefined : () => jumpTo(scheduleRef)}
          onQuotation={() => jumpTo(quotationRef)}
          onLogged={() => {
            setActivityKey((k) => k + 1);
            refreshLeadFromServer();
          }}
        />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin p-4 space-y-4">
        {tab === "activity" ? (
          <ContactTimeline
            leadId={lead.id}
            defaultRep={draft.assigned_to}
            refreshKey={activityKey}
            onActivityChange={refreshLeadFromServer}
          />
        ) : (
          <>
            <div className="rounded-xl border border-black/[0.08] p-3 bg-[#FAFAFA] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#737373]">Deal value</span>
                {editing ? (
                  <Input
                    type="number"
                    min="0"
                    value={draft.value ?? ""}
                    onChange={(e) => set("value", e.target.value === "" ? 0 : Number(e.target.value))}
                    placeholder="0"
                    className="h-8 w-[144px] text-right font-mono font-medium tabular-nums"
                  />
                ) : (
                  <span className="font-medium text-[#171717] text-lg tabular-nums">
                    {formatCurrency(draft.value)}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#737373]">Stage</span>
                {editing ? (
                  <Select value={draft.stage} onValueChange={(v) => set("stage", v)}>
                    <SelectTrigger className="h-8 w-[144px] text-xs"><SelectValue /></SelectTrigger>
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
                ) : (
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md bg-white border border-black/[0.06]"
                    style={{ color: stage.textColor || stage.color }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
                    {stage.label}
                  </span>
                )}
              </div>
            </div>

            {/* Automated Lead Score & Qualification Card */}
            <div className="space-y-2.5">
              <LeadScoreMeter
                result={scoreResult}
                daysSinceResponse={Number(draft.days_since_response) || 0}
                isFrozen={isScoreFrozen}
                compact
              />
              {!editing && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-full h-8 text-xs justify-between"
                  onClick={() => {
                    if (scoringOpen) {
                      setDraft(lead);
                      setScoringOpen(false);
                    } else {
                      setScoringOpen(true);
                    }
                  }}
                >
                  <span className="flex items-center gap-1.5">
                    <SlidersHorizontal size={13} strokeWidth={1.5} aria-hidden="true" />
                    {scoringOpen ? "Hide qualification questions" : "Update qualification score"}
                  </span>
                  {scoringOpen ? (
                    <ChevronUp size={14} strokeWidth={1.5} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={14} strokeWidth={1.5} aria-hidden="true" />
                  )}
                </Button>
              )}
              {(editing || scoringOpen) && (
                <div className="rounded-xl border border-black/[0.08] bg-[#FAFAFA] p-3 space-y-3">
                  <LeadScoringQuestionnaire
                    value={draft.lead_scoring}
                    onChange={(next) => set("lead_scoring", next)}
                    inactivityPenalty={isScoreFrozen ? 0 : Number(draft.inactivity_penalty) || 0}
                    daysSinceResponse={Number(draft.days_since_response) || 0}
                    isFrozen={isScoreFrozen}
                    compact
                  />
                  {!editing && scoringOpen && (
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/[0.06]">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={savingScore}
                        onClick={() => {
                          setDraft(lead);
                          setScoringOpen(false);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={savingScore}
                        onClick={saveScoreOnly}
                        className="gap-1.5"
                      >
                        <Save size={13} strokeWidth={1.5} />
                        {savingScore ? "Saving" : "Save score"}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <Field label="Assigned rep">
              <RepSelect
                value={draft.assigned_to}
                reps={reps}
                onAddRep={onAddRep}
                onChange={(name) => {
                  setDraft((d) => ({ ...d, assigned_to: name }));
                  onAssign(lead.id, name);
                }}
              />
            </Field>

            <div ref={scheduleRef}>
              <LeadScheduleCard
                draft={draft}
                set={set}
                editing={editing}
                locked={followUpLocked}
                onComplete={() => setCompleteOpen(true)}
              />
            </div>

            <div ref={quotationRef}>
              <LeadQuotationCard draft={draft} set={set} editing={editing} />
            </div>

            <LeadMeetingsSection lead={draft} />

            <div className="space-y-3">
              <Field label="Contact name">
                {editing ? (
                  <Input value={draft.name || ""} onChange={(e) => set("name", e.target.value)} className="h-9" />
                ) : (
                  <span className="text-sm text-[#171717]">{draft.name}</span>
                )}
              </Field>
              <Field label="Company">
                {editing ? (
                  <Input value={draft.company || ""} onChange={(e) => set("company", e.target.value)} className="h-9" />
                ) : (
                  <span className="text-sm text-[#171717] flex items-center gap-2">
                    <Building2 size={14} strokeWidth={1.5} className="text-[#737373]" aria-hidden="true" />
                    {draft.company || "—"}
                  </span>
                )}
              </Field>
              <Field label="Email">
                {editing ? (
                  <Input type="email" value={draft.email || ""} onChange={(e) => set("email", e.target.value)} className="h-9" />
                ) : (
                  <span className="text-sm text-[#171717] flex items-center gap-2">
                    <Mail size={14} strokeWidth={1.5} className="text-[#737373]" aria-hidden="true" />
                    {draft.email || "—"}
                  </span>
                )}
              </Field>
              <Field label="Mobile number">
                {editing ? (
                  <Input
                    type="tel"
                    value={draft.phone || ""}
                    onChange={(e) => set("phone", e.target.value)}
                    className="h-9 font-mono"
                    placeholder="+91 98765 43210"
                  />
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-mono text-[#171717] flex items-center gap-2 min-w-0">
                      <Phone size={14} strokeWidth={1.5} className="text-[#737373] shrink-0" aria-hidden="true" />
                      <span className="truncate">{draft.phone || "—"}</span>
                    </span>
                    <QuickMobileEdit lead={lead} canEdit={canEditMobile} onSaved={mobileSaved} />
                  </div>
                )}
              </Field>
              <Field label="Alternate mobile">
                {editing ? (
                  <Input
                    type="tel"
                    value={draft.alt_phone || ""}
                    onChange={(e) => set("alt_phone", e.target.value)}
                    className="h-9 font-mono"
                    placeholder="+91 98765 43210"
                  />
                ) : (
                  <span className="text-sm font-mono text-[#171717] flex items-center gap-2 min-w-0">
                    <Phone size={14} strokeWidth={1.5} className="text-[#737373] shrink-0" aria-hidden="true" />
                    <span className="truncate">{draft.alt_phone || "—"}</span>
                  </span>
                )}
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Source">
                {editing ? (
                  <Select value={draft.source} onValueChange={(v) => set("source", v)}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {SOURCES.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <span className="text-sm text-[#171717]">{draft.source || "—"}</span>
                )}
              </Field>
              <Field label="Last contact">
                {editing ? (
                  <Input
                    type="date"
                    value={draft.last_contact_date || ""}
                    onChange={(e) => set("last_contact_date", e.target.value)}
                    className="h-9 font-mono text-xs"
                  />
                ) : (
                  <span className="text-sm font-mono text-[#171717] tabular-nums flex items-center gap-2">
                    <Calendar size={14} strokeWidth={1.5} className="text-[#737373]" aria-hidden="true" />
                    {draft.last_contact_date || "—"}
                  </span>
                )}
              </Field>
            </div>

            <Field label="Notes">
              {editing ? (
                <Textarea value={draft.notes || ""} onChange={(e) => set("notes", e.target.value)} rows={4} />
              ) : (
                <p className="text-sm text-[#171717] whitespace-pre-wrap">{draft.notes || "No notes yet"}</p>
              )}
            </Field>

            <Field label="Customer requirements">
              <LeadRequirements items={draft.requirements} onChange={(v) => set("requirements", v)} editable={editing} />
            </Field>
          </>
        )}
      </div>

      {canDeleteLead && (
        <div className="p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:pb-3 border-t border-black/[0.08] shrink-0">
          <Button
            type="button"
            variant="ghost"
            className="w-full text-destructive hover:text-destructive hover:bg-destructive/5 gap-2"
            onClick={() => setConfirmDeleteOpen(true)}
          >
            <Trash2 size={15} strokeWidth={1.5} /> Delete lead
          </Button>
        </div>
      )}

      {canDeleteLead && (
        <AlertDialog open={confirmDeleteOpen} onOpenChange={(o) => !deleting && setConfirmDeleteOpen(o)}>
          <AlertDialogContent className="sm:max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this lead?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently removes <span className="font-medium text-[#171717]">{lead.name}</span> and cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                disabled={deleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleting ? "Deleting" : "Delete lead"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      <CompleteFollowUpDialog
        open={completeOpen && !followUpLocked}
        lead={draft}
        onClose={() => setCompleteOpen(false)}
        onDone={followUpDone}
      />
    </div>
  );
}

function TabBtn({ active, onClick, children }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`px-3 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/25 ${
        active ? "border-primary text-[#171717]" : "border-transparent text-[#737373] hover:text-[#171717]"
      }`}
    >
      {children}
    </button>
  );
}
