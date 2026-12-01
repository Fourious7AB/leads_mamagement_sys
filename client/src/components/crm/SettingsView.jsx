import React, { useState, useCallback } from "react";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, LogOut, LifeBuoy, AlertCircle } from "lucide-react";
import TeamAccounts from "./TeamAccounts";
import ChangePasswordCard from "./ChangePasswordCard";
import AccountActivityList from "./AccountActivityList";

export default function SettingsView({ onManageTeam, onHelp, isAdmin = false }) {
  const { user, isLoadingAuth, checkUserAuth, logout } = useAuth();
  const [userError, setUserError] = useState("");

  const loadUser = useCallback(async () => {
    setUserError("");
    const loaded = await checkUserAuth();
    if (!loaded) {
      setUserError("Could not load account profile");
    }
  }, [checkUserAuth]);

  const loadingUser = isLoadingAuth && !user;

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-black/[0.08] bg-white p-5">
          <h3 className="font-medium text-[#171717] text-base mb-3">Account profile</h3>
          {loadingUser ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-56" />
              <Skeleton className="h-4 w-28" />
            </div>
          ) : userError ? (
            <div className="flex items-center justify-between gap-2 text-xs text-[#DC2626]">
              <span className="flex items-center gap-2"><AlertCircle size={14} strokeWidth={1.5} /> {userError}</span>
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={loadUser}>Retry</Button>
            </div>
          ) : user ? (
            <div className="text-sm text-[#171717] space-y-2">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#737373]">Name</span>
                <span className="font-medium truncate">{user.full_name || "—"}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#737373]">Email</span>
                <span className="font-mono text-xs break-all text-right">{user.email || "—"}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#737373]">Role</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-[#F4F4F5] border border-black/[0.06] text-[#525252]">
                  {user.role === "admin" ? "Admin" : "Staff"}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        <div className="rounded-xl border border-black/[0.08] bg-white p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-medium text-[#171717] text-base mb-1">Session and guide</h3>
            <p className="text-sm text-[#737373]">Manage this device session or review quick workspace tips</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {onHelp && (
              <Button onClick={onHelp} variant="outline" className="gap-2">
                <LifeBuoy size={16} strokeWidth={1.5} className="text-[#737373]" /> Workspace guide
              </Button>
            )}
            <Button
              onClick={() => logout(false)}
              variant="outline"
              className="gap-2 text-destructive hover:text-destructive"
            >
              <LogOut size={16} strokeWidth={1.5} /> Log out
            </Button>
          </div>
        </div>
      </div>

      <ChangePasswordCard />

      {isAdmin && (
        <>
          <div className="rounded-xl border border-black/[0.08] bg-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-medium text-[#171717] text-base mb-1">Sales team</h3>
              <p className="text-sm text-[#737373]">Add or edit the salespeople assigned to leads</p>
            </div>
            <Button onClick={onManageTeam} variant="outline" className="gap-2">
              <Users size={16} strokeWidth={1.5} className="text-[#737373]" /> Manage sales team
            </Button>
          </div>

          <TeamAccounts />

          <AccountActivityList />
        </>
      )}
    </div>
  );
}
