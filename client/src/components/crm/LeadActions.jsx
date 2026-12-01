import React, { useState } from "react";
import { Phone, MessageCircle, Mail, CalendarClock, FileText } from "lucide-react";
import ComposeDialog from "./ComposeDialog";
import { telHref, logActivity } from "@/lib/communication";
import { isFollowUpLocked } from "@/lib/crmConstants";

// Buttons inside a draggable card must not start a drag.
const stop = (e) => e.stopPropagation();

export default function LeadActions({ lead, variant = "full", onFollowUp, onQuotation, onLogged, className = "" }) {
  const [compose, setCompose] = useState(null);

  const hasPhone = !!lead?.phone;
  const hasEmail = !!lead?.email;
  const followUpLocked = isFollowUpLocked(lead);

  const handleCall = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!hasPhone) return;
    try {
      await logActivity({ lead, type: "call", summary: `Outbound call to ${lead.name}` });
      onLogged?.();
    } catch (err) {
      // still dial below
    }
    window.location.href = telHref(lead.phone);
  };

  const openCompose = (channel) => (e) => {
    e.stopPropagation();
    setCompose(channel);
  };

  const dialog = (
    <ComposeDialog
      open={!!compose}
      channel={compose}
      lead={lead}
      onClose={() => setCompose(null)}
      onLogged={onLogged}
    />
  );

  if (variant === "compact") {
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        <IconBtn
          icon={Phone}
          label="Call"
          disabled={!hasPhone}
          href={hasPhone ? telHref(lead.phone) : undefined}
          onClick={handleCall}
        />
        <IconBtn
          icon={MessageCircle}
          label="WhatsApp"
          disabled={!hasPhone}
          onClick={openCompose("whatsapp")}
        />
        <IconBtn
          icon={Mail}
          label="Email"
          disabled={!hasEmail}
          onClick={openCompose("email")}
        />
        {dialog}
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="grid grid-cols-3 gap-2">
        <Tile
          icon={Phone}
          label="Call"
          disabled={!hasPhone}
          href={hasPhone ? telHref(lead.phone) : undefined}
          onClick={handleCall}
        />
        <Tile
          icon={MessageCircle}
          label="WhatsApp"
          disabled={!hasPhone}
          onClick={openCompose("whatsapp")}
        />
        <Tile
          icon={Mail}
          label="Email"
          disabled={!hasEmail}
          onClick={openCompose("email")}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Tile
          icon={CalendarClock}
          label="Follow-up"
          disabled={followUpLocked}
          title={followUpLocked ? "Follow-ups are disabled for closed leads" : "Follow-up"}
          onClick={onFollowUp}
        />
        <Tile icon={FileText} label="Quotation" onClick={onQuotation} />
      </div>
      {dialog}
    </div>
  );
}

function Tile({ icon: Icon, label, disabled, onClick, href, title }) {
  const cls = `flex flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2.5 h-14 text-xs font-medium transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 ${
    disabled
      ? "border-black/[0.06] bg-[#FAFAFA] text-[#A3A3A3] cursor-not-allowed"
      : "border-black/[0.08] bg-white text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717] cursor-pointer"
  }`;

  if (href && !disabled) {
    return (
      <a href={href} title={title} aria-label={label} onClick={onClick} onMouseDown={stop} onTouchStart={stop} onPointerDown={stop} className={cls}>
        <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
        {label}
      </a>
    );
  }
  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      aria-label={label}
      onClick={onClick}
      onMouseDown={stop}
      onTouchStart={stop}
      onPointerDown={stop}
      className={cls}
    >
      <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
      {label}
    </button>
  );
}

function IconBtn({ icon: Icon, label, disabled, onClick, href }) {
  const cls = `w-7 h-7 rounded-lg flex items-center justify-center transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 ${
    disabled ? "text-[#D4D4D8]" : "text-[#737373] hover:bg-[#F4F4F5] hover:text-[#171717]"
  }`;
  const title = disabled ? `${label} unavailable` : label;

  if (disabled) {
    return (
      <span title={title} aria-hidden="true" className={`${cls} pointer-events-none`}>
        <Icon size={15} strokeWidth={1.5} />
      </span>
    );
  }
  if (href) {
    return (
      <a href={href} title={title} aria-label={title} onClick={onClick} onMouseDown={stop} onTouchStart={stop} onPointerDown={stop} className={cls}>
        <Icon size={15} strokeWidth={1.5} />
      </a>
    );
  }
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      onMouseDown={stop}
      onTouchStart={stop}
      onPointerDown={stop}
      className={cls}
    >
      <Icon size={15} strokeWidth={1.5} />
    </button>
  );
}
