import React from "react";
import { Label } from "@/components/ui/label";

export default function InspectorField({ label, children }) {
  return (
    <div>
      <Label className="text-[0.7rem] tracking-wide text-[#64748B] uppercase font-medium mb-1.5 block">{label}</Label>
      {children}
    </div>
  );
}