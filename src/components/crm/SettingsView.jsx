import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Users, LogOut } from "lucide-react";
import TeamAccounts from "./TeamAccounts";
import ChangePasswordCard from "./ChangePasswordCard";
import AccountActivityList from "./AccountActivityList";

export default function SettingsView({ onManageTeam, isAdmin = false }) {
  const { logout } = useAuth();
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="rounded-md border border-[#E2E8F0] bg-white p-5">
        <h3 className="font-heading font-bold text-[#0F172A] mb-3">Account Profile</h3>
        {user ? (
          <div className="text-sm text-[#334155] space-y-1">
            <div><span className="text-[#64748B]">Name:</span> {user.full_name || "—"}</div>
            <div className="break-all"><span className="text-[#64748B]">Email:</span> {user.email || "—"}</div>
            <div><span className="text-[#64748B]">Role:</span> {user.role === "admin" ? "Admin" : "Staff"}</div>
          </div>
        ) : (
          <p className="text-sm text-[#94A3B8]">Loading account…</p>
        )}
      </div>

      <ChangePasswordCard />

      {isAdmin && (
        <>
          <div className="rounded-md border border-[#E2E8F0] bg-white p-5">
            <h3 className="font-heading font-bold text-[#0F172A] mb-1">Sales Team</h3>
            <p className="text-sm text-[#64748B] mb-3">Add or edit the salespeople you assign leads to.</p>
            <Button onClick={onManageTeam} variant="outline" className="gap-1.5">
              <Users size={16} /> Manage Sales Team
            </Button>
          </div>

          <TeamAccounts />

          <AccountActivityList />
        </>
      )}

      <div className="rounded-md border border-[#E2E8F0] bg-white p-5">
        <h3 className="font-heading font-bold text-[#0F172A] mb-1">Session</h3>
        <p className="text-sm text-[#64748B] mb-3">Sign out of Vais CRM on this device.</p>
        <Button onClick={() => logout(false)} variant="outline" className="gap-1.5 text-destructive hover:text-destructive">
          <LogOut size={16} /> Log out
        </Button>
      </div>
    </div>
  );
}