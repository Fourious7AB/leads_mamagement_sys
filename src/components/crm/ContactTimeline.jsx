import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Phone, Mail, Calendar, StickyNote, MessageSquare, Plus, Trash2, Clock, MessageCircle, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const TYPES = [
  { key: "call", label: "Call", icon: Phone, color: "#3B82F6" },
  { key: "email", label: "Email", icon: Mail, color: "#8B5CF6" },
  { key: "meeting", label: "Meeting", icon: Calendar, color: "#F59E0B" },
  { key: "sms", label: "SMS", icon: MessageSquare, color: "#10B981" },
  { key: "whatsapp", label: "WhatsApp", icon: MessageCircle, color: "#22C55E" },
  { key: "follow_up", label: "Follow-Up", icon: CalendarClock, color: "#0EA5E9" },
  { key: "note", label: "Note", icon: StickyNote, color: "#64748B" },
];

const today = () => new Date().toISOString().slice(0, 10);

export default function ContactTimeline({ leadId, defaultRep = "", refreshKey = 0 }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("call");
  const [summary, setSummary] = useState("");
  const [date, setDate] = useState(today());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setOpen(false);
    base44.entities.ContactLog.filter({ lead_id: leadId }, "-occurred_at", 100)
      .then((data) => { if (active) setLogs(data); })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [leadId, refreshKey]);

  const add = async () => {
    if (!summary.trim() || saving) return;
    setSaving(true);
    try {
      const created = await base44.entities.ContactLog.create({
        lead_id: leadId,
        type,
        summary: summary.trim(),
        occurred_at: date || today(),
        logged_by: defaultRep || "",
      });
      setLogs((prev) => [created, ...prev]);
      setSummary("");
      setType("call");
      setDate(today());
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    try {
      await base44.entities.ContactLog.delete(id);
      setLogs((prev) => prev.filter((l) => l.id !== id));
    } catch {
      // Keep the item visible if deletion fails.
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-heading font-bold text-[#0F172A] text-sm">Activity</h4>
        <Button size="sm" variant={open ? "ghost" : "outline"} onClick={() => setOpen((v) => !v)} className="gap-1.5 h-8">
          <Plus size={14} /> Log
        </Button>
      </div>

      {open && (
        <div className="rounded-md border border-[#E2E8F0] p-3 bg-[#F8FAFC] space-y-2 mb-4">
          <div className="grid grid-cols-2 gap-2">
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => {
                  const TIcon = t.icon;
                  return (
                    <SelectItem key={t.key} value={t.key}>
                      <span className="flex items-center gap-2"><TIcon size={13} /> {t.label}</span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-9" />
          </div>
          <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} placeholder="What happened in this conversation?" />
          <Button onClick={add} disabled={!summary.trim() || saving} className="w-full bg-primary hover:bg-primary/90 h-9">
            {saving ? "Saving…" : "Save Entry"}
          </Button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="w-6 h-6 border-4 border-[#E2E8F0] border-t-primary rounded-full animate-spin" />
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-8">
          <Clock size={20} className="mx-auto text-[#CBD5E1] mb-2" />
          <p className="text-xs text-[#94A3B8]">No activity logged yet.</p>
        </div>
      ) : (
        <div className="relative">
          <div className="absolute left-[15px] top-3 bottom-3 w-px bg-[#E2E8F0]" />
          {logs.map((log) => {
            const t = TYPES.find((x) => x.key === log.type) || TYPES[TYPES.length - 1];
            const Icon = t.icon;
            return (
              <div key={log.id} className="relative flex gap-3 pb-4 group last:pb-0">
                <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 z-10 border border-white" style={{ backgroundColor: `${t.color}1A`, color: t.color }}>
                  <Icon size={14} />
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#0F172A]">{t.label}</span>
                    <span className="text-[0.7rem] text-[#94A3B8]">{log.occurred_at}</span>
                    <button onClick={() => remove(log.id)} className="ml-auto opacity-0 group-hover:opacity-100 text-[#94A3B8] hover:text-destructive transition-opacity">
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <p className="text-sm text-[#334155] mt-0.5 whitespace-pre-wrap break-words">{log.summary}</p>
                  {log.logged_by && <p className="text-[0.7rem] text-[#94A3B8] mt-0.5">Logged by {log.logged_by}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}