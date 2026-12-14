import { Stethoscope, PhoneCall, ArrowRight } from "lucide-react";

interface WelcomeCanvasProps {
  onOpenEmergency: () => void;
  onFocusComposer: () => void;
}

export function WelcomeCanvas({
  onOpenEmergency,
  onFocusComposer,
}: WelcomeCanvasProps) {
  return (
    <div className="flex flex-1 flex-col justify-center px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        {/* Heading & Natural Description */}
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#0F2942] sm:text-[28px]">
            Healthcare guidance, when you need it.
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-[15px]">
            Ask everyday health questions in plain language or get immediate first-aid steps and emergency support.
          </p>
        </div>

        {/* Two Main Services Only */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={onFocusComposer}
            className="flex min-h-[136px] flex-col justify-between rounded-lg border border-slate-200 bg-white p-4.5 text-left shadow-[0_1px_3px_rgba(15,41,66,0.06)] transition-colors duration-150 hover:border-[#0F766E] hover:bg-[#F7F8FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2942]"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-50 text-[#0F766E]">
                  <Stethoscope className="h-5 w-5" />
                </div>
                <span className="font-display text-base font-semibold text-[#0F2942]">
                  Health Assistant
                </span>
              </div>
              <p className="text-[13px] leading-relaxed text-slate-600">
                Describe symptoms, understand common conditions, and learn when to see a doctor.
              </p>
            </div>

            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
              <span>Ask a health question</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenEmergency}
            className="flex min-h-[136px] flex-col justify-between rounded-lg border border-red-200 bg-red-50/60 p-4.5 text-left shadow-[0_1px_3px_rgba(200,30,30,0.06)] transition-colors duration-150 hover:border-[#C81E1E] hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E1E]"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#C81E1E] text-white">
                    <PhoneCall className="h-4.5 w-4.5" />
                  </div>
                  <span className="font-display text-base font-semibold text-[#991B1B]">
                    Emergency Guidance
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-[#C81E1E]">
                  112
                </span>
              </div>
              <p className="text-[13px] leading-relaxed text-slate-700">
                Check emergency warning signs, get short first-aid steps, and call 112 in India.
              </p>
            </div>

            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C81E1E]">
              <span>Open emergency guidance</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
