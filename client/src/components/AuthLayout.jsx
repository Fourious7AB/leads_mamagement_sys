import React from "react";
import { Image } from "@/components/ui/image";
import { VAIS_LOGO } from "@/lib/brand";

export default function AuthLayout({ icon: Icon = null, title, subtitle = "", footer = null, children, showStatusIcon = false }) {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-[#FAFAFA] px-4 py-8">
      <div className="w-full max-w-[420px]">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 shrink-0 flex items-center justify-center">
              <Image src={VAIS_LOGO} alt="VAIS" fittingType="fit" className="w-full h-full mix-blend-multiply" />
            </div>
            <span className="text-base font-semibold text-[#171717] leading-none">Vais CRM</span>
          </div>

          {showStatusIcon && Icon && (
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#F4F4F5] border border-black/[0.08] mb-3 text-[#525252]">
              <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
            </div>
          )}

          <h1 className="text-2xl font-medium tracking-[-0.02em] text-[#171717]">{title}</h1>
          {subtitle && <p className="text-sm text-[#525252] mt-1.5">{subtitle}</p>}
        </div>

        <div className="bg-white rounded-2xl border border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-6">
          {children}
        </div>

        {footer && (
          <p className="text-center text-sm text-[#525252] mt-6">{footer}</p>
        )}
      </div>
    </div>
  );
}
