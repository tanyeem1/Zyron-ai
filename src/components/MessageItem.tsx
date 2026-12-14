import { useState } from "react";
import { Check, Copy, RotateCcw, AlertCircle, Loader2 } from "lucide-react";
import type { ChatMessage } from "../types/chat";
import { ZyronLogo } from "./ZyronLogo";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { EmergencyBanner } from "./EmergencyBanner";

interface MessageItemProps {
  message: ChatMessage;
  isStreaming?: boolean;
  isLatestAssistant?: boolean;
  onRegenerate?: () => void;
  onOpenEmergencySection?: () => void;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function MessageItem({
  message,
  isStreaming = false,
  isLatestAssistant = false,
  onRegenerate,
  onOpenEmergencySection,
}: MessageItemProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="flex max-w-[88%] sm:max-w-[76%] flex-col items-end gap-1.5">
          {message.content.trim() && (
            <div className="rounded-lg border border-slate-200 bg-[#F3F5F7] px-4 py-2.5 text-[15px] leading-relaxed text-[#0F2942] whitespace-pre-wrap break-words">
              {message.content}
            </div>
          )}
          <span className="px-1 text-[11px] tabular-nums text-slate-400">
            You · {formatTime(message.createdAt)}
          </span>
        </div>
      </div>
    );
  }

  if (
    message.role === "assistant" &&
    !isStreaming &&
    !message.error &&
    !message.content.trim()
  ) {
    return null;
  }

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 shrink-0">
        <ZyronLogo size={22} />
      </div>

      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-display font-semibold text-[#0F2942]">
            ZYRON
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="tabular-nums text-slate-400">
            {formatTime(message.createdAt)}
          </span>
        </div>

        {message.isEmergencyFlagged && (
          <EmergencyBanner
            compact
            reason="Possible emergency symptoms mentioned. Please call 112 (India) or local emergency services immediately."
            onOpenEmergencySection={onOpenEmergencySection}
          />
        )}

        {message.error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-[#991B1B]">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C81E1E]" />
              <div className="flex-1 space-y-2">
                <p>{message.error}</p>
                {onRegenerate && (
                  <button
                    type="button"
                    onClick={onRegenerate}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-[#991B1B] transition-colors hover:bg-red-100/40 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Try again</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : !message.content && isStreaming ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 py-1 text-sm text-slate-500"
          >
            <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
            <span>Preparing response...</span>
          </div>
        ) : (
          <MarkdownRenderer
            content={message.content}
            isStreaming={isStreaming}
          />
        )}

        {!isStreaming && message.content && (
          <div className="flex flex-wrap items-center gap-1 pt-0.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-[#F7F8FA] hover:text-[#0F2942] whitespace-nowrap shrink-0"
              aria-label="Copy response"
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

            {isLatestAssistant && onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-[#F7F8FA] hover:text-[#0F2942] whitespace-nowrap shrink-0"
                aria-label="Regenerate response"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Regenerate</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
