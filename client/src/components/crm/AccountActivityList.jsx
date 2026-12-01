import React, { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { History, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function AccountActivityList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    base44.entities.AccountActivity.list("-created_date", 20)
      .then(setItems)
      .catch(() => setError("Could not load account activity"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="rounded-xl border border-black/[0.08] bg-white p-5">
      <div className="flex items-center gap-2">
        <History size={16} strokeWidth={1.5} className="text-[#737373]" aria-hidden="true" />
        <h3 className="font-medium text-[#171717] text-base">Account activity log</h3>
      </div>
      <p className="text-xs text-[#737373] mt-1">Recent credential and access events</p>

      <div className="mt-3">
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : error ? (
          <div className="flex items-center justify-between gap-2 text-xs text-[#DC2626] rounded-lg bg-[#FEF2F2] p-3">
            <span className="flex items-center gap-2"><AlertCircle size={14} strokeWidth={1.5} /> {error}</span>
            <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={load}>Retry</Button>
          </div>
        ) : items.length === 0 ? (
          <p className="text-xs text-[#737373]">No account changes recorded yet</p>
        ) : (
          <ul className="divide-y divide-black/[0.06]">
            {items.map((item) => (
              <li key={item.id} className="py-3 first:pt-1 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="text-sm font-medium text-[#171717]">{item.action}</span>
                  <span className="text-xs font-mono text-[#737373] tabular-nums">
                    {item.created_date ? new Date(item.created_date).toLocaleString() : ""}
                  </span>
                </div>
                <div className="text-xs text-[#525252] mt-0.5 break-all">
                  {item.detail}
                  {item.actor && <span className="text-[#737373]"> · by {item.actor}</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
