import { useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { VAIS_LOGO } from "@/lib/brand";

export default function PageNotFound() {
  const location = useLocation();
  const pageName = location.pathname.substring(1);

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-6 bg-[#FAFAFA]">
      <div className="max-w-md w-full bg-white border border-black/[0.08] rounded-2xl p-6 text-center space-y-5">
        <div className="flex items-center justify-center gap-2">
          <div className="w-8 h-8 shrink-0">
            <Image src={VAIS_LOGO} alt="VAIS" fittingType="fit" className="w-full h-full mix-blend-multiply" />
          </div>
          <span className="text-sm font-semibold text-[#171717]">Vais CRM</span>
        </div>

        <div className="space-y-2">
          <div className="font-mono text-4xl font-medium text-[#737373] tabular-nums">404</div>
          <h1 className="text-xl font-medium text-[#171717]">Page not found</h1>
          <p className="text-sm text-[#525252] leading-relaxed">
            The route <span className="font-mono text-xs text-[#171717]">/{pageName}</span> does not exist in this workspace.
          </p>
        </div>

        <div>
          <Button variant="outline" onClick={() => { window.location.href = "/"; }} className="gap-2">
            <ArrowLeft size={16} strokeWidth={1.5} />
            Back to pipeline
          </Button>
        </div>
      </div>
    </div>
  );
}
