import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LifeBuoy } from "lucide-react";

const TIPS = [
  "Drag lead cards between columns to move them through the pipeline.",
  "Select a lead to inspect its deal value, quotation, and activity timeline.",
  "Use the Team menu to add salespeople and assign deals.",
  "Log calls, WhatsApp messages, emails, and meetings inside a lead's Activity tab.",
];

export default function HelpDialog({ open, onClose }) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LifeBuoy size={18} strokeWidth={1.5} className="text-[#737373]" />
            Workspace guide
          </DialogTitle>
        </DialogHeader>
        <ul className="space-y-2.5 text-sm text-[#525252]">
          {TIPS.map((t, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-[#737373]">Need access changes or support? Contact your workspace administrator.</p>
      </DialogContent>
    </Dialog>
  );
}
