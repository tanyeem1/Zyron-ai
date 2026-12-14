import { useState } from "react";
import { PhoneCall, AlertCircle, Copy, Check, ArrowRight } from "lucide-react";

interface EmergencyBannerProps {
  reason?: string;
  compact?: boolean;
  onOpenEmergencySection?: () => void;
}

export function EmergencyBanner({
  reason,
  compact = false,
  onOpenEmergencySection,
}: EmergencyBannerProps) {
  const [copiedNumber, setCopiedNumber] = useState(false);

  const handleCopy112 = async () => {
    try {
      await navigator.clipboard.writeText("112");
      setCopiedNumber(true);
      setTimeout(() => setCopiedNumber(false), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      role="alert"
      className={`rounded-lg border border-red-200 bg-red-50 text-slate-900 shadow-[0_1px_3px_rgba(200,30,30,0.06)] ${
        compact ? "p-3.5" : "p-4 sm:p-5"
      }`}
    >
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#C81E1E]" />
          <div className="space-y-1">
            <h2 className="font-display text-sm font-semibold text-[#991B1B] sm:text-base">
              Medical Emergency — Call 112 Immediately
            </h2>
            <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
              {reason ||
                "Do not wait for online guidance if someone is in immediate danger. Call emergency services right away."}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
          <a
            href="tel:112"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#C81E1E] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E1E] whitespace-nowrap shrink-0"
          >
            <PhoneCall className="h-4 w-4" />
            <span>CALL 112</span>
          </a>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy112}
              className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-[#991B1B] transition-colors duration-150 hover:bg-red-100/50 whitespace-nowrap shrink-0"
              aria-label="Copy emergency number 112"
            >
              {copiedNumber ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0F766E]" />
                  <span className="text-[#0F766E]">112 Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy 112</span>
                </>
              )}
            </button>

            {onOpenEmergencySection && (
              <button
                type="button"
                onClick={onOpenEmergencySection}
                className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#0F2942] transition-colors duration-150 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <span>Emergency Steps</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
