import React, { useState } from "react";
import { Phone, MessageCircle, Mail, CalendarClock, FileText } from "lucide-react";
import ComposeDialog from "./ComposeDialog";
import { telHref, logActivity } from "@/lib/communication";
import { isFollowUpLocked } from "@/lib/crmConstants";

const COLORS = {
  call: "#3B82F6",
  whatsapp: "#22C55E",
  email: "#8B5CF6",
  followUp: "#0EA5E9",
  quotation: "#F59E0B",
};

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
      <div className={`flex items-center gap-0.5 ${className}`}>
        <IconBtn
          icon={Phone}
          label="Call"
          color={COLORS.call}
          disabled={!hasPhone}
          href={hasPhone ? telHref(lead.phone) : undefined}
          onClick={handleCall}
        />
        <IconBtn
          icon={MessageCircle}
          label="WhatsApp"
          color={COLORS.whatsapp}
          disabled={!hasPhone}
          onClick={openCompose("whatsapp")}
        />
        <IconBtn
          icon={Mail}
          label="Email"
          color={COLORS.email}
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
          color={COLORS.call}
          disabled={!hasPhone}
          href={hasPhone ? telHref(lead.phone) : undefined}
          onClick={handleCall}
        />
        <Tile
          icon={MessageCircle}
          label="WhatsApp"
          color={COLORS.whatsapp}
          disabled={!hasPhone}
          onClick={openCompose("whatsapp")}
        />
        <Tile
          icon={Mail}
          label="Email"
          color={COLORS.email}
          disabled={!hasEmail}
          onClick={openCompose("email")}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Tile
          icon={CalendarClock}
          label="Follow-Up"
          color={COLORS.followUp}
          disabled={followUpLocked}
          title={followUpLocked ? "Follow-ups are disabled for closed leads" : "Follow-Up"}
          onClick={onFollowUp}
        />
        <Tile icon={FileText} label="Quotation" color={COLORS.quotation} onClick={onQuotation} />
      </div>
      {dialog}
    </div>
  );
}

function Tile({ icon: Icon, label, color, disabled, onClick, href, title }) {
  const cls = `flex flex-col items-center justify-center gap-1 rounded-md border px-2 py-2.5 min-h-[56px] text-[0.7rem] font-medium transition-colors ${
    disabled
      ? "border-[#E2E8F0] text-[#CBD5E1] cursor-not-allowed"
      : "border-[#E2E8F0] hover:bg-[#F8FAFC] cursor-pointer"
  }`;
  const style = disabled ? undefined : { color };

  if (href && !disabled) {
    return (
      <a href={href} title={title} onClick={onClick} onMouseDown={stop} onTouchStart={stop} onPointerDown={stop} className={cls} style={style}>
        <Icon size={16} />
        {label}
      </a>
    );
  }
  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      onClick={onClick}
      onMouseDown={stop}
      onTouchStart={stop}
      onPointerDown={stop}
      className={cls}
      style={style}
    >
      <Icon size={16} />
      {label}
    </button>
  );
}

function IconBtn({ icon: Icon, label, color, disabled, onClick, href }) {
  const cls = `w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
    disabled ? "text-[#CBD5E1]" : "hover:bg-[#F1F5F9]"
  }`;
  const style = disabled ? undefined : { color };
  const title = disabled ? `${label} unavailable` : label;

  // Disabled actions stay non-interactive so a tap still selects the card behind them.
  if (disabled) {
    return (
      <span title={title} className={`${cls} pointer-events-none`}>
        <Icon size={15} />
      </span>
    );
  }
  if (href) {
    return (
      <a href={href} title={title} onClick={onClick} onMouseDown={stop} onTouchStart={stop} onPointerDown={stop} className={cls} style={style}>
        <Icon size={15} />
      </a>
    );
  }
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      onMouseDown={stop}
      onTouchStart={stop}
      onPointerDown={stop}
      className={cls}
      style={style}
    >
      <Icon size={15} />
    </button>
  );
}