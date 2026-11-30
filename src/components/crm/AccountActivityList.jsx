import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { History } from "lucide-react";

// Admin-only audit trail of credential and account changes.
export default function AccountActivityList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.AccountActivity.list("-created_date", 20)
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="rounded-md border border-[#E2E8F0] bg-white p-4 md:p-5">
      <div className="flex items-center gap-2">
        <History size={16} className="text-primary" />
        <h3 className="font-heading font-bold text-[#0F172A] text-sm">Account Activity Log</h3>
      </div>
      <p className="text-xs text-[#64748B] mt-1">Recent credential and access changes.</p>

      <div className="mt-3">
        {loading ? (
          <p className="text-xs text-[#94A3B8]">Loading activity...</p>
        ) : items.length === 0 ? (
          <p className="text-xs text-[#94A3B8]">No account changes recorded yet.</p>
        ) : (
          <ul className="divide-y divide-[#E2E8F0]">
            {items.map((item) => (
              <li key={item.id} className="py-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <span className="text-sm font-medium text-[#0F172A]">{item.action}</span>
                  <span className="text-[0.7rem] text-[#94A3B8]">
                    {item.created_date ? new Date(item.created_date).toLocaleString() : ""}
                  </span>
                </div>
                <div className="text-xs text-[#64748B] mt-0.5 break-all">
                  {item.detail}
                  {item.actor && <span className="text-[#94A3B8]"> · by {item.actor}</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}