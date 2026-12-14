import { useState, useRef, type KeyboardEvent } from "react";
import {
  ChevronRight,
  ArrowUp,
  Square,
  Loader2,
  Copy,
  Check,
  RotateCcw,
  AlertCircle,
} from "lucide-react";
import { EmergencyBanner } from "./EmergencyBanner";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { ZyronLogo } from "./ZyronLogo";

const EMERGENCY_SCENARIOS = [
  {
    id: "chest-pain",
    label: "Chest pain or pressure",
    prompt:
      "Someone is having sudden chest pain, tightness, or pressure. What immediate emergency steps should we take right now?",
  },
  {
    id: "breathing",
    label: "Difficulty breathing or choking",
    prompt:
      "Someone is struggling to breathe or choking right now. Give immediate short first-aid steps while calling emergency help.",
  },
  {
    id: "stroke",
    label: "Stroke signs (face droop, arm weakness, slurred speech)",
    prompt:
      "Someone has sudden face drooping, arm weakness, or slurred speech. What should we do immediately?",
  },
  {
    id: "bleeding",
    label: "Severe or uncontrolled bleeding",
    prompt:
      "Someone has heavy bleeding that is not stopping easily. Give short, clear immediate first-aid steps.",
  },
  {
    id: "unconscious",
    label: "Unconscious or not waking up",
    prompt:
      "Someone collapsed and is unconscious or unresponsive. What immediate safety and first-aid steps should we take?",
  },
  {
    id: "allergy",
    label: "Severe allergic reaction or swelling",
    prompt:
      "Someone has sudden throat or tongue swelling and trouble breathing from an allergic reaction. What should we do immediately?",
  },
];

export function EmergencyGuidanceView() {
  const [input, setInput] = useState("");
  const [activePrompt, setActivePrompt] = useState<string | null>(null);
  const [responseContent, setResponseContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const submitLockRef = useRef(false);

  const runEmergencyGuidance = async (promptText: string) => {
    const cleaned = promptText.trim();
    if (!cleaned || submitLockRef.current) return;

    if (abortRef.current) {
      abortRef.current.abort();
    }

    submitLockRef.current = true;
    const controller = new AbortController();
    abortRef.current = controller;

    setActivePrompt(cleaned);
    setResponseContent("");
    setError(null);
    setIsStreaming(true);

    let accumulated = "";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: cleaned }],
          section: "emergency",
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errData = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(
          errData.error || `Request failed with status ${res.status}`
        );
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const chunk of events) {
          const lines = chunk.split("\n");
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;

            let parsed: { text?: string; error?: string; done?: boolean };
            try {
              parsed = JSON.parse(jsonStr);
            } catch {
              continue;
            }

            if (parsed.error) {
              throw new Error(parsed.error);
            }

            if (parsed.text) {
              accumulated += parsed.text;
              setResponseContent(accumulated);
            }
          }
        }
      }

      if (!accumulated.trim()) {
        throw new Error(
          "Could not load emergency first-aid guidance. Please call 112 immediately."
        );
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve guidance. Please call 112 immediately."
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      submitLockRef.current = false;
      setIsStreaming(false);
    }
  };

  const handleStop = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    submitLockRef.current = false;
    setIsStreaming(false);
  };

  const handleSubmit = () => {
    if (!input.trim() || isStreaming) return;
    const text = input.trim();
    setInput("");
    void runEmergencyGuidance(text);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleCopy = async () => {
    if (!responseContent) return;
    try {
      await navigator.clipboard.writeText(responseContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="zyron-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-7">
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Prominent Red Emergency Banner & CALL 112 */}
        <EmergencyBanner reason="For users in India: tap CALL 112 immediately to open your phone dialer and reach emergency services." />

        {/* Clear Emergency Warning Signs */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,41,66,0.04)]">
          <h3 className="font-display text-sm font-semibold text-[#0F2942]">
            Emergency Warning Signs — Call 112 Right Away
          </h3>
          <ul className="mt-2.5 grid grid-cols-1 gap-1.5 text-xs leading-relaxed text-slate-700 sm:grid-cols-2 sm:text-[13px]">
            <li>• Chest pain, pressure, or tightness</li>
            <li>• Trouble breathing, gasping, or choking</li>
            <li>• Face drooping, arm weakness, or slurred speech</li>
            <li>• Heavy bleeding that will not stop</li>
            <li>• Unconsciousness, collapse, or seizures</li>
            <li>• Severe allergic swelling of throat or tongue</li>
          </ul>
        </div>

        {/* Immediate Emergency Situation Input */}
        <div className="rounded-lg border border-slate-200 bg-[#F7F8FA] p-4">
          <label
            htmlFor="emergency-situation-input"
            className="block font-display text-sm font-semibold text-[#0F2942]"
          >
            Immediate First-Aid Guidance
          </label>
          <p className="mt-1 text-xs text-slate-600">
            Describe what is happening to receive short, clear steps while help is on the way.
          </p>

          <div className="mt-3 flex items-center gap-2">
            <input
              id="emergency-situation-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g., Sudden chest pain, choking, severe burn..."
              className="min-h-[44px] flex-1 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#C81E1E] focus:outline-none"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={handleStop}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-slate-800 text-white hover:bg-slate-700"
                aria-label="Stop guidance"
              >
                <Square className="h-4 w-4 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!input.trim()}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-md bg-[#C81E1E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap"
              >
                <span>Get Steps</span>
                <ArrowUp className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Live AI Emergency Response */}
        {(activePrompt || isStreaming || error) && (
          <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <ZyronLogo size={20} />
                <span className="font-display text-sm font-semibold text-[#0F2942]">
                  ZYRON First-Aid Instructions
                </span>
              </div>

              {!isStreaming && responseContent && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-[#F7F8FA] hover:text-[#0F2942] whitespace-nowrap shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#0F766E]" />
                        <span className="text-[#0F766E]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  {activePrompt && (
                    <button
                      type="button"
                      onClick={() => void runEmergencyGuidance(activePrompt)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-[#F7F8FA] hover:text-[#0F2942] whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Refresh</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-[#991B1B]">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C81E1E]" />
                  <div className="flex-1 space-y-2">
                    <p>{error}</p>
                    {activePrompt && (
                      <button
                        type="button"
                        onClick={() => void runEmergencyGuidance(activePrompt)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-[#991B1B] hover:bg-red-100/40"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Try again</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : !responseContent && isStreaming ? (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 py-2 text-sm text-slate-600"
              >
                <Loader2 className="h-4 w-4 animate-spin text-[#C81E1E]" />
                <span>Preparing immediate first-aid steps...</span>
              </div>
            ) : (
              <MarkdownRenderer
                content={responseContent}
                isStreaming={isStreaming}
              />
            )}
          </div>
        )}

        {/* Accessible Emergency Scenarios List */}
        <div>
          <h3 className="mb-2 font-display text-xs font-semibold uppercase tracking-wide text-slate-500">
            Select an emergency for immediate steps
          </h3>
          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {EMERGENCY_SCENARIOS.map((item) => {
              const isSelected = activePrompt === item.prompt;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => void runEmergencyGuidance(item.prompt)}
                  className={`flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium transition-colors disabled:opacity-60 ${
                    isSelected
                      ? "bg-red-50 text-[#991B1B]"
                      : "text-slate-800 hover:bg-[#F7F8FA] hover:text-[#0F2942]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#C81E1E]" />
                    <span>{item.label}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
