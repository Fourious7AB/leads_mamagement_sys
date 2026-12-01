import React, { useState, useEffect, useCallback, useId } from "react";
import { base44 } from "@/api/base44Client";
import { extractApiError } from "@/lib/apiClient";
import { useToast } from "@/components/ui/use-toast";
import {
  Phone,
  Mail,
  Calendar,
  StickyNote,
  MessageSquare,
  Plus,
  Trash2,
  Clock,
  MessageCircle,
  CalendarClock,
  AlertCircle,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { OUTREACH_CONTACT_TYPES } from "@/lib/leadScoring";

const TYPES = [
  { key: "call", label: "Call", icon: Phone },
  { key: "email", label: "Email", icon: Mail },
  { key: "meeting", label: "Meeting", icon: Calendar },
  { key: "sms", label: "SMS", icon: MessageSquare },
  { key: "whatsapp", label: "WhatsApp", icon: MessageCircle },
  { key: "follow_up", label: "Follow-up", icon: CalendarClock },
  { key: "note", label: "Note", icon: StickyNote },
];

const today = () => new Date().toISOString().slice(0, 10);

export default function ContactTimeline({
  leadId,
  defaultRep = "",
  refreshKey = 0,
  onActivityChange,
}) {
  const uid = useId();
  const { toast } = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("call");
  const [summary, setSummary] = useState("");
  const [date, setDate] = useState(today());
  const [contactedCustomer, setContactedCustomer] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const isOutreachType = OUTREACH_CONTACT_TYPES.has(type);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    base44.entities.ContactLog.filter({ lead_id: leadId }, "-occurred_at", 100)
      .then((data) => setLogs(data))
      .catch(() => setError("Could not load activity history."))
      .finally(() => setLoading(false));
  }, [leadId]);

  useEffect(() => {
    setOpen(false);
    load();
  }, [load, refreshKey]);

  const add = async () => {
    if (!summary.trim() || saving) return;
    setSaving(true);
    try {
      const payload = {
        lead_id: leadId,
        type,
        summary: summary.trim(),
        occurred_at: date || today(),
        logged_by: defaultRep || "",
      };
      if (isOutreachType) {
        payload.contacted_customer = contactedCustomer;
      }
      const created = await base44.entities.ContactLog.create(payload);
      setLogs((prev) => [created, ...prev]);
      setSummary("");
      setType("call");
      setDate(today());
      setContactedCustomer(true);
      setOpen(false);
      onActivityChange?.();
    } catch (e) {
      toast({
        title: "Could not save activity entry",
        description: extractApiError(e),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const setContactedStatus = async (log, nextValue) => {
    if (updatingId === log.id || log.contacted_customer === nextValue) return;
    setUpdatingId(log.id);
    try {
      const updated = await base44.entities.ContactLog.update(log.id, {
        contacted_customer: nextValue,
      });
      setLogs((prev) => prev.map((item) => (item.id === log.id ? { ...item, ...updated } : item)));
      onActivityChange?.();
    } catch (e) {
      toast({
        title: "Could not update contact status",
        description: extractApiError(e),
        variant: "destructive",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const remove = async (id) => {
    try {
      await base44.entities.ContactLog.delete(id);
      setLogs((prev) => prev.filter((l) => l.id !== id));
      onActivityChange?.();
    } catch (e) {
      toast({
        title: "Could not delete activity entry",
        description: extractApiError(e),
        variant: "destructive",
      });
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium text-[#171717] text-sm">Activity</h4>
        <Button
          type="button"
          size="sm"
          variant={open ? "ghost" : "outline"}
          onClick={() => setOpen((v) => !v)}
          className="gap-1.5 h-8"
        >
          <Plus size={14} strokeWidth={1.5} /> Log
        </Button>
      </div>

      {open && (
        <div className="rounded-xl border border-black/[0.08] p-3 bg-[#FAFAFA] space-y-2.5 mb-4">
          <div className="grid grid-cols-2 gap-2">
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => {
                  const TIcon = t.icon;
                  return (
                    <SelectItem key={t.key} value={t.key}>
                      <span className="flex items-center gap-2">
                        <TIcon size={14} strokeWidth={1.5} className="text-[#737373]" />
                        {t.label}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 font-mono text-xs"
            />
          </div>

          {isOutreachType && (
            <div className="rounded-lg border border-black/[0.08] bg-white px-3 py-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs font-medium text-[#171717]">
                  Contacted customer?
                </Label>
                <div
                  role="radiogroup"
                  aria-label="Contacted customer"
                  className="inline-flex items-center rounded-lg border border-black/[0.08] bg-[#F4F4F5] p-0.5"
                >
                  <label
                    className={`relative inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors duration-150 ease-unslop has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/30 ${
                      contactedCustomer
                        ? "bg-primary text-white shadow-sm"
                        : "text-[#525252] hover:text-[#171717]"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${uid}-contacted`}
                      value="yes"
                      checked={contactedCustomer}
                      onChange={() => setContactedCustomer(true)}
                      className="sr-only"
                    />
                    <Check size={12} strokeWidth={2} aria-hidden="true" />
                    Yes
                  </label>
                  <label
                    className={`relative inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors duration-150 ease-unslop has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-destructive/30 ${
                      !contactedCustomer
                        ? "bg-[#DC2626] text-white shadow-sm"
                        : "text-[#525252] hover:text-[#171717]"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${uid}-contacted`}
                      value="no"
                      checked={!contactedCustomer}
                      onChange={() => setContactedCustomer(false)}
                      className="sr-only"
                    />
                    <X size={12} strokeWidth={2} aria-hidden="true" />
                    No
                  </label>
                </div>
              </div>
              <p className="text-[11px] text-[#737373] leading-snug">
                {contactedCustomer
                  ? "Yes resets the 7-day (-10) and 30-day (-20) no-response score reduction."
                  : "No counts toward automatic 7-day (-10) and 30-day (-20) score reductions."}
              </p>
            </div>
          )}

          <Textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={3}
            placeholder="What happened in this conversation"
          />
          <Button type="button" onClick={add} disabled={!summary.trim() || saving} className="w-full h-9">
            {saving ? "Saving" : "Save entry"}
          </Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3 py-2">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] p-3 text-xs text-[#DC2626] flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertCircle size={14} strokeWidth={1.5} className="shrink-0" /> {error}
          </span>
          <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={load}>
            Retry
          </Button>
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-8">
          <Clock size={18} strokeWidth={1.5} className="mx-auto text-[#737373] mb-2" />
          <p className="text-xs text-[#737373]">No activity logged yet</p>
        </div>
      ) : (
        <div className="relative">
          <div className="absolute left-[15px] top-3 bottom-3 w-px bg-black/[0.08]" />
          {logs.map((log) => {
            const t = TYPES.find((x) => x.key === log.type) || TYPES[TYPES.length - 1];
            const Icon = t.icon;
            const showContactControl = OUTREACH_CONTACT_TYPES.has(log.type);
            const isYes = log.contacted_customer === true;
            const isNo = log.contacted_customer === false;
            const busy = updatingId === log.id;

            return (
              <div key={log.id} className="relative flex gap-3 pb-4 group last:pb-0">
                <div className="w-8 h-8 rounded-lg bg-[#F4F4F5] border border-black/[0.06] text-[#525252] flex items-center justify-center shrink-0 z-10">
                  <Icon size={14} strokeWidth={1.5} />
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-[#171717]">{t.label}</span>
                    <span className="text-xs font-mono text-[#737373] tabular-nums">{log.occurred_at}</span>
                    <button
                      type="button"
                      aria-label={`Delete ${t.label} entry`}
                      title="Delete entry"
                      onClick={() => remove(log.id)}
                      className="ml-auto p-1 rounded-md opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 text-[#737373] hover:text-destructive transition-opacity duration-150"
                    >
                      <Trash2 size={14} strokeWidth={1.5} />
                    </button>
                  </div>

                  <p className="text-sm text-[#525252] mt-0.5 whitespace-pre-wrap break-words">
                    {log.summary}
                  </p>

                  {showContactControl && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/[0.06] bg-[#FAFAFA] px-2.5 py-1.5">
                      <span className="text-[11px] font-medium text-[#525252]">
                        Contacted customer?
                      </span>
                      <div
                        role="group"
                        aria-label={`Contacted customer for ${t.label} on ${log.occurred_at}`}
                        className="inline-flex items-center rounded-md border border-black/[0.08] bg-white p-0.5 gap-0.5"
                      >
                        <button
                          type="button"
                          disabled={busy}
                          aria-pressed={isYes}
                          onClick={() => setContactedStatus(log, true)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
                            isYes
                              ? "bg-primary text-white"
                              : "text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717]"
                          }`}
                        >
                          <Check size={11} strokeWidth={2} aria-hidden="true" />
                          Yes
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          aria-pressed={isNo}
                          onClick={() => setContactedStatus(log, false)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/30 ${
                            isNo
                              ? "bg-[#DC2626] text-white"
                              : "text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717]"
                          }`}
                        >
                          <X size={11} strokeWidth={2} aria-hidden="true" />
                          No
                        </button>
                      </div>
                    </div>
                  )}

                  {log.logged_by && (
                    <p className="text-xs text-[#737373] mt-1">Logged by {log.logged_by}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
