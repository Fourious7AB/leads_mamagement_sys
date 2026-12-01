import React from "react";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { VAIS_LOGO } from "@/lib/brand";

const UserNotRegisteredError = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] bg-[#FAFAFA] px-4 py-8">
      <div className="max-w-md w-full p-6 bg-white rounded-2xl border border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div className="flex items-center justify-center gap-2 mb-5">
          <div className="w-8 h-8 shrink-0">
            <Image src={VAIS_LOGO} alt="VAIS" fittingType="fit" className="w-full h-full mix-blend-multiply" />
          </div>
          <span className="text-sm font-semibold text-[#171717]">Vais CRM</span>
        </div>

        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#FEF2F2] border border-[#DC2626]/20 text-[#DC2626]">
            <ShieldAlert size={18} strokeWidth={1.5} aria-hidden="true" />
          </div>
          <h1 className="text-xl font-medium text-[#171717]">Access restricted</h1>
          <p className="text-sm text-[#525252] leading-relaxed">
            Your account is not registered for this workspace. Ask your Vais CRM administrator to send an invitation.
          </p>
        </div>

        <div className="mt-5 p-4 bg-[#FAFAFA] border border-black/[0.06] rounded-xl text-xs text-[#525252] space-y-2">
          <p className="font-medium text-[#171717]">Troubleshooting steps</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Verify you are signed in with your work email</li>
            <li>Request an invite from your workspace administrator</li>
            <li>Sign out and try another account</li>
          </ul>
        </div>

        <div className="mt-5">
          <Button variant="outline" className="w-full" onClick={() => { window.location.href = "/login"; }}>
            Return to sign in
          </Button>
        </div>
      </div>
    </div>
  );
};

export default UserNotRegisteredError;
