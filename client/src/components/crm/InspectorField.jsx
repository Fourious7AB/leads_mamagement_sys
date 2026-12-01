import React from "react";
import { Label } from "@/components/ui/label";

export default function InspectorField({ label, children }) {
  return (
    <div>
      <Label className="text-xs font-medium text-[#737373] mb-1.5 block">{label}</Label>
      {children}
    </div>
  );
}
