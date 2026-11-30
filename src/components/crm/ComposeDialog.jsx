import React, { useState, useEffect } from "react";
import { MessageCircle, Mail, Send, AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  WHATSAPP_TEMPLATES,
  EMAIL_TEMPLATES,
  fillTemplate,
  whatsappHref,
  mailtoHref,
  logActivity,
} from "@/lib/communication";

export default function ComposeDialog({ open, onClose, channel, lead, onLogged }) {
  const isWhatsApp = channel === "whatsapp";
  const templates = isWhatsApp ? WHATSAPP_TEMPLATES : EMAIL_TEMPLATES;
  const [activeKey, setActiveKey] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = templates[0];
    setActiveKey(t.key);
    setSubject(isWhatsApp ? "" : fillTemplate(t.subject, lead));
    setBody(fillTemplate(isWhatsApp ? t.message : t.body, lead));
  }, [open, channel, lead?.id]);

  if (!lead) return null;

  const apply = (t) => {
    setActiveKey(t.key);
    setSubject(isWhatsApp ? "" : fillTemplate(t.subject, lead));
    setBody(fillTemplate(isWhatsApp ? t.message : t.body, lead));
  };

  const target = isWhatsApp ? lead.phone : lead.email;

  const send = async () => {
    if (!target || sending) return;
    setSending(true);
    // Opened synchronously inside the click so mobile browsers don't block it.
    const href = isWhatsApp ? whatsappHref(lead.phone, body) : mailtoHref(lead.email, subject, body);
    if (isWhatsApp) window.open(href, "_blank", "noopener,noreferrer");
    else window.location.href = href;
    try {
      await logActivity({
        lead,
        type: isWhatsApp ? "whatsapp" : "email",
        summary: isWhatsApp ? body : `Subject: ${subject}\n\n${body}`,
      });
      onLogged?.();
    } finally {
      setSending(false);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading flex items-center gap-2 text-left">
            {isWhatsApp ? (
              <MessageCircle size={18} className="text-[#22C55E] shrink-0" />
            ) : (
              <Mail size={18} className="text-[#8B5CF6] shrink-0" />
            )}
            <span className="truncate">
              {isWhatsApp ? "WhatsApp" : "Email"} · {lead.name}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {!target && (
            <div className="flex items-start gap-2 rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-2.5 text-xs text-[#92400E]">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>
                This lead has no {isWhatsApp ? "phone number" : "email address"} saved. Add one in the lead
                details first.
              </span>
            </div>
          )}

          <div>
            <Label className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium">Template</Label>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {templates.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => apply(t)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                    activeKey === t.key
                      ? "bg-primary text-white border-transparent"
                      : "bg-white text-[#64748B] border-[#E2E8F0] hover:bg-[#F8FAFC]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {!isWhatsApp && (
            <div>
              <Label className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium">Subject</Label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} className="h-9 mt-1.5" />
            </div>
          )}

          <div>
            <Label className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium">Message</Label>
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={7} className="mt-1.5" />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={send}
            disabled={!target || sending}
            className="gap-1.5 bg-primary hover:bg-primary/90"
          >
            <Send size={14} />
            {sending ? "Opening…" : isWhatsApp ? "Open WhatsApp" : "Open Email"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}