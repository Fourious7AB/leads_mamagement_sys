import React, { useState, useRef } from "react";
import { X, Building2, Mail, Phone, Calendar, Trash2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STAGES, STAGE_MAP, SOURCES, PRIORITIES, formatCurrency, initials, isFollowUpLocked, hidesFollowUpDate } from "@/lib/crmConstants";
import { logActivity } from "@/lib/communication";
import RepSelect from "./RepSelect";
import ContactTimeline from "./ContactTimeline";
import Field from "./InspectorField";
import LeadScheduleCard from "./LeadScheduleCard";
import LeadQuotationCard from "./LeadQuotationCard";
import LeadMeetingsSection from "./LeadMeetingsSection";
import LeadActions from "./LeadActions";
import LeadRequirements from "./LeadRequirements";
import CompleteFollowUpDialog from "./CompleteFollowUpDialog";
import QuickMobileEdit from "./QuickMobileEdit";
import useCurrentUser from "@/hooks/useCurrentUser";

export default function LeadInspector({ lead, onUpdate, onAssign, onAddRep, onDelete, onClose, onFollowUpComplete, reps = [], canDelete = true }) {
  const [draft, setDraft] = useState(lead);
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState("details");
  const [activityKey, setActivityKey] = useState(0);
  const [completeOpen, setCompleteOpen] = useState(false);
  const scheduleRef = useRef(null);
  const quotationRef = useRef(null);
  const { user, isAdmin } = useCurrentUser();

  React.useEffect(() => {
    setDraft(lead);
    setEditing(false);
    setTab("details");
  }, [lead?.id]);

  React.useEffect(() => {
    if (!editing && lead) setDraft(lead);
  }, [lead, editing]);

  if (!lead || !draft) {
    return (
      <div className="hidden lg:flex flex-col items-center justify-center h-full text-center px-6 text-[#94A3B8]">
        <div className="w-14 h-14 rounded-full bg-[#F1F5F9] flex items-center justify-center mb-3">
          <Mail size={22} />
        </div>
        <p className="font-heading font-semibold text-[#0F172A] text-sm">No lead selected</p>
        <p className="text-xs mt-1">Select a lead from the pipeline to view and edit details.</p>
      </div>
    );
  }

  const stage = STAGES.find((s) => s.key === draft.stage) || STAGES[0];

  // Admins may set the mobile number on any lead; staff only on leads assigned to them.
  const canEditMobile = isAdmin || (!!user?.full_name && lead.assigned_to === user.full_name);

  // Lost leads accept no follow-up scheduling, editing, or completion.
  const followUpLocked = isFollowUpLocked(draft);

  // The quick mobile editor saves on its own — just resync the views.
  const mobileSaved = (updated) => {
    setDraft(updated);
    setActivityKey((k) => k + 1);
    onFollowUpComplete?.(updated);
  };

  const save = () => {
    if (lead.stage && draft.stage !== lead.stage) {
      logActivity({
        lead,
        type: "note",
        summary: `Stage changed from ${STAGE_MAP[lead.stage]?.label || lead.stage} to ${STAGE_MAP[draft.stage]?.label || draft.stage}`,
      }).then(() => setActivityKey((k) => k + 1)).catch(() => {});
    }
    // A won deal or delivered project keeps no follow-up date, so nothing reminds anyone.
    onUpdate(hidesFollowUpDate(draft) ? { ...draft, next_follow_up: "" } : draft);
    setEditing(false);
  };

  // The follow-up dialog already saved the lead — just resync the views.
  const followUpDone = (updated) => {
    setCompleteOpen(false);
    setDraft(updated);
    setActivityKey((k) => k + 1);
    onFollowUpComplete?.(updated);
  };

  const set = (field, value) => setDraft((d) => ({ ...d, [field]: value }));

  // Quick actions jump to the matching card and open it for editing.
  const jumpTo = (ref) => {
    setTab("details");
    setEditing(true);
    requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white border-l border-[#E2E8F0]">
      <div className="px-4 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold shrink-0" style={{ backgroundColor: stage.color }}>
            {initials(draft.name)}
          </div>
          <div className="min-w-0">
            <div className="font-heading font-bold text-[#0F172A] truncate">{draft.name}</div>
            <div className="text-xs text-[#64748B] truncate">{draft.company || "No company"}</div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {editing ? (
            <>
              <Button size="sm" variant="ghost" onClick={() => { setDraft(lead); setEditing(false); }}>Cancel</Button>
              <Button size="sm" onClick={save} className="bg-primary hover:bg-primary/90 gap-1.5">
                <Save size={14} /> Save
              </Button>
            </>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>Edit</Button>
          )}
          {onClose && (
            <Button size="icon" variant="ghost" className="lg:hidden" onClick={onClose}>
              <X size={18} />
            </Button>
          )}
        </div>
      </div>

      <div className="px-4 flex shrink-0 border-b border-[#E2E8F0]">
        <TabBtn active={tab === "details"} onClick={() => setTab("details")}>Details</TabBtn>
        <TabBtn active={tab === "activity"} onClick={() => setTab("activity")}>Activity</TabBtn>
      </div>

      <div className="px-4 pt-4 shrink-0">
        <LeadActions
          lead={draft}
          onFollowUp={followUpLocked ? undefined : () => jumpTo(scheduleRef)}
          onQuotation={() => jumpTo(quotationRef)}
          onLogged={() => setActivityKey((k) => k + 1)}
        />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin p-4 space-y-4">
        {tab === "activity" ? (
          <ContactTimeline leadId={lead.id} defaultRep={draft.assigned_to} refreshKey={activityKey} />
        ) : (
        <>
        {/* Deal value + stage */}
        <div className="rounded-md border border-[#E2E8F0] p-3 bg-[#F8FAFC]">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium">Deal Value</span>
            {editing ? (
              <Input
                type="number"
                min="0"
                value={draft.value ?? ""}
                onChange={(e) => set("value", e.target.value === "" ? 0 : Number(e.target.value))}
                placeholder="0"
                className="h-8 w-[150px] text-right font-heading font-semibold"
              />
            ) : (
              <span className="font-heading font-bold text-[#0F172A] text-lg">{formatCurrency(draft.value)}</span>
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium">Stage</span>
            {editing ? (
              <Select value={draft.stage} onValueChange={(v) => set("stage", v)}>
                <SelectTrigger className="h-8 w-[150px] text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STAGES.map((s) => (
                    <SelectItem key={s.key} value={s.key}>
                      <span className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                        {s.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full" style={{ backgroundColor: `${stage.color}14`, color: stage.color }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
                {stage.label}
              </span>
            )}
          </div>
        </div>

        {/* Rep assignment — updates instantly */}
        <Field label="Assigned Rep">
          <RepSelect
            value={draft.assigned_to}
            reps={reps}
            onAddRep={onAddRep}
            onChange={(name) => { setDraft((d) => ({ ...d, assigned_to: name })); onAssign(lead.id, name); }}
          />
        </Field>

        {/* Follow-up scheduling & remarks */}
        <div ref={scheduleRef}>
          <LeadScheduleCard draft={draft} set={set} editing={editing} locked={followUpLocked} onComplete={() => setCompleteOpen(true)} />
        </div>

        {/* Quotation tracking */}
        <div ref={quotationRef}>
          <LeadQuotationCard draft={draft} set={set} editing={editing} />
        </div>

        {/* Meeting scheduling, tracking & history */}
        <LeadMeetingsSection lead={draft} />

        {/* Contact details */}
        <div className="space-y-3">
          <Field label="Contact Name">
            {editing ? <Input value={draft.name || ""} onChange={(e) => set("name", e.target.value)} className="h-9" /> : <span className="text-sm text-[#0F172A]">{draft.name}</span>}
          </Field>
          <Field label="Company">
            {editing ? <Input value={draft.company || ""} onChange={(e) => set("company", e.target.value)} className="h-9" /> : <span className="text-sm text-[#0F172A] flex items-center gap-1.5"><Building2 size={13} className="text-[#64748B]" />{draft.company || "—"}</span>}
          </Field>
          <Field label="Email">
            {editing ? <Input type="email" value={draft.email || ""} onChange={(e) => set("email", e.target.value)} className="h-9" /> : <span className="text-sm text-[#0F172A] flex items-center gap-1.5"><Mail size={13} className="text-[#64748B]" />{draft.email || "—"}</span>}
          </Field>
          <Field label="Mobile No.">
            {editing ? (
              <Input type="tel" value={draft.phone || ""} onChange={(e) => set("phone", e.target.value)} className="h-9" placeholder="+91 98765 43210" />
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-[#0F172A] flex items-center gap-1.5 min-w-0">
                  <Phone size={13} className="text-[#64748B] shrink-0" />
                  <span className="truncate">{draft.phone || "—"}</span>
                </span>
                <QuickMobileEdit lead={lead} canEdit={canEditMobile} onSaved={mobileSaved} />
              </div>
            )}
          </Field>
          <Field label="Alternate Mobile No.">
            {editing ? (
              <Input type="tel" value={draft.alt_phone || ""} onChange={(e) => set("alt_phone", e.target.value)} className="h-9" placeholder="+91 98765 43210" />
            ) : (
              <span className="text-sm text-[#0F172A] flex items-center gap-1.5 min-w-0">
                <Phone size={13} className="text-[#64748B] shrink-0" />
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
                <SelectContent>{SOURCES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            ) : <span className="text-sm text-[#0F172A]">{draft.source || "—"}</span>}
          </Field>
          <Field label="Priority">
            {editing ? (
              <Select value={draft.priority} onValueChange={(v) => set("priority", v)}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p.key} value={p.key}>{p.label}</SelectItem>)}</SelectContent>
              </Select>
            ) : <span className="text-sm text-[#0F172A]">{draft.priority || "medium"}</span>}
          </Field>
        </div>

        <Field label="Last Contact">
          {editing ? <Input type="date" value={draft.last_contact_date || ""} onChange={(e) => set("last_contact_date", e.target.value)} className="h-9" /> : <span className="text-sm text-[#0F172A] flex items-center gap-1.5"><Calendar size={13} className="text-[#64748B]" />{draft.last_contact_date || "—"}</span>}
        </Field>

        <Field label="Notes">
          {editing ? <Textarea value={draft.notes || ""} onChange={(e) => set("notes", e.target.value)} rows={4} /> : <p className="text-sm text-[#0F172A] whitespace-pre-wrap">{draft.notes || "No notes yet."}</p>}
        </Field>

        <Field label="Customer Requirements">
          <LeadRequirements items={draft.requirements} onChange={(v) => set("requirements", v)} editable={editing} />
        </Field>
        </>
        )}
      </div>

      {canDelete && (
        <div className="p-3 border-t border-[#E2E8F0] shrink-0">
          <Button variant="ghost" className="w-full text-destructive hover:text-destructive hover:bg-destructive/5 gap-2" onClick={() => onDelete(lead)}>
            <Trash2 size={15} /> Delete Lead
          </Button>
        </div>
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
      onClick={onClick}
      className={`px-3 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
        active ? "border-primary text-[#0F172A]" : "border-transparent text-[#64748B] hover:text-[#0F172A]"
      }`}
    >
      {children}
    </button>
  );
}