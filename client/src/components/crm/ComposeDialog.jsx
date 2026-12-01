import React, { useState, useEffect } from "react";
import { MessageCircle, Mail, Send, AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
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
          <DialogTitle className="flex items-center gap-2 text-left">
            {isWhatsApp ? (
              <MessageCircle size={18} strokeWidth={1.5} className="text-[#737373] shrink-0" />
            ) : (
              <Mail size={18} strokeWidth={1.5} className="text-[#737373] shrink-0" />
            )}
            <span className="truncate">
              {isWhatsApp ? "WhatsApp" : "Email"} · {lead.name}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {!target && (
            <div className="flex items-start gap-2 rounded-xl border border-[#D97706]/30 bg-[#FFFBEB] p-3 text-xs text-[#92400E]">
              <AlertTriangle size={14} strokeWidth={1.5} className="mt-0.5 shrink-0" />
              <span>
                This lead has no {isWhatsApp ? "phone number" : "email address"} saved. Add one in the lead details first.
              </span>
            </div>
          )}

          <div>
            <Label className="text-xs font-medium text-[#737373]">Template</Label>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {templates.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => apply(t)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors duration-150 ease-unslop ${
                    activeKey === t.key
                      ? "bg-[#171717] text-white border-[#171717]"
                      : "bg-white text-[#525252] border-black/[0.08] hover:bg-[#F4F4F5]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {!isWhatsApp && (
            <div>
              <Label className="text-xs font-medium text-[#737373]">Subject</Label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} className="h-9 mt-1.5" />
            </div>
          )}

          <div>
            <Label className="text-xs font-medium text-[#737373]">Message</Label>
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={7} className="mt-1.5" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={send} disabled={!target || sending} className="gap-2">
            <Send size={14} strokeWidth={1.5} />
            {sending ? "Opening" : isWhatsApp ? "Open WhatsApp" : "Open Email"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
