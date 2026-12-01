import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function RepSelect({ value, onChange, reps = [], onAddRep, className = "" }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");

  const submit = async () => {
    const n = name.trim();
    if (!n) return;
    await onAddRep({ name: n });
    onChange(n);
    setName("");
    setAdding(false);
  };

  return (
    <div className={className}>
      <div className="flex items-center gap-2">
        <Select value={value || "Unassigned"} onValueChange={onChange}>
          <SelectTrigger className="h-9 flex-1"><SelectValue placeholder="Select salesperson" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Unassigned">Unassigned</SelectItem>
            {reps.map((r) => <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {onAddRep && (
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="h-9 w-9 shrink-0"
            title="Add salesperson"
            onClick={() => setAdding((v) => !v)}
          >
            <Plus size={16} strokeWidth={1.5} />
          </Button>
        )}
      </div>
      {adding && (
        <div className="flex items-center gap-2 mt-2">
          <Input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Salesperson name"
            className="h-9"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                submit();
              }
            }}
          />
          <Button type="button" size="sm" className="h-9" onClick={submit}>Add</Button>
        </div>
      )}
    </div>
  );
}
