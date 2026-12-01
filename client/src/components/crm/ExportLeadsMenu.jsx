import React, { useState } from "react";
import { Download, FileText, FileSpreadsheet, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/use-toast";
import { exportLeadsCsv, exportLeadsExcel, exportLeadsPdf } from "@/lib/leadExport";

const FORMATS = [
  { key: "pdf", label: "Export as PDF", hint: "Print-ready table", icon: FileText },
  { key: "excel", label: "Export as Excel", hint: "Spreadsheet (.xls)", icon: FileSpreadsheet },
  { key: "csv", label: "Export as CSV", hint: "Raw data (.csv)", icon: FileDown },
];

export default function ExportLeadsMenu({ leads = [] }) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const count = leads.length;

  const run = (key) => {
    if (count === 0) {
      toast({ title: "No leads to export", description: "Clear the search or rep filter first", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      if (key === "pdf") exportLeadsPdf(leads);
      else if (key === "excel") exportLeadsExcel(leads);
      else exportLeadsCsv(leads);
      toast({ title: `Exported ${count} lead${count === 1 ? "" : "s"}`, description: `${key.toUpperCase()} downloaded` });
    } catch (e) {
      toast({ title: "Export failed", description: "Please try again", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2 px-3 shrink-0" disabled={busy} title="Export leads" aria-label="Export leads">
          <Download size={16} strokeWidth={1.5} className="text-[#525252]" />
          <span className="hidden lg:inline">Export</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs font-mono font-normal text-[#737373] tabular-nums">
          {count} lead{count === 1 ? "" : "s"} to export
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {FORMATS.map(({ key, label, hint, icon: Icon }) => (
          <DropdownMenuItem key={key} onClick={() => run(key)} className="gap-2.5 cursor-pointer">
            <Icon size={16} strokeWidth={1.5} className="text-[#525252]" />
            <span className="flex flex-col">
              <span className="text-sm text-[#171717]">{label}</span>
              <span className="text-xs text-[#737373]">{hint}</span>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
