import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LifeBuoy } from "lucide-react";

const TIPS = [
  "Drag lead cards between columns to move them through the pipeline.",
  "Click a lead to open its details and activity history on the right.",
  "Use the Team button to add your salespeople and assign leads.",
  "Log calls, emails, and meetings in a lead's Activity tab.",
];

export default function HelpDialog({ open, onClose }) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="font-heading flex items-center gap-2">
            <LifeBuoy size={18} /> Help
          </DialogTitle>
        </DialogHeader>
        <ul className="space-y-2 text-sm text-[#334155]">
          {TIPS.map((t, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-primary font-bold">•</span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-[#64748B]">Need more help? Contact your workspace administrator.</p>
      </DialogContent>
    </Dialog>
  );
}