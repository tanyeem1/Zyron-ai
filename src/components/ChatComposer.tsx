import {
  useRef,
  useState,
  useEffect,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { ArrowUp, Square } from "lucide-react";

interface ChatComposerProps {
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
}

export function ChatComposer({
  isStreaming,
  onSend,
  onStop,
  textareaRef: externalRef,
}: ChatComposerProps) {
  const [input, setInput] = useState("");
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = externalRef ?? internalRef;
  const submitLockRef = useRef(false);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input, textareaRef]);

  useEffect(() => {
    if (!isStreaming && input === "") {
      submitLockRef.current = false;
    }
  }, [isStreaming, input]);

  const canSend = input.trim().length > 0 && !isStreaming;

  const submit = () => {
    if (!canSend || submitLockRef.current) return;
    submitLockRef.current = true;
    const payloadText = input.trim();
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    onSend(payloadText);
    queueMicrotask(() => {
      submitLockRef.current = false;
    });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="shrink-0 border-t border-slate-200 bg-white px-3 pt-2.5 pb-3 sm:px-6 sm:pb-4">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-end gap-2 rounded-lg border border-slate-300 bg-[#F7F8FA] p-1.5 transition-colors focus-within:border-[#0F2942] focus-within:bg-white">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a health question..."
            aria-label="Ask ZYRON a health question"
            className="zyron-scroll max-h-[160px] min-h-[44px] flex-1 resize-none bg-transparent px-2.5 py-2.5 text-[15px] leading-snug text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-slate-800 text-white transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2942]"
              aria-label="Stop generating"
              title="Stop generating"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!canSend}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#0F2942] text-white transition-colors hover:bg-[#163A5C] disabled:cursor-not-allowed disabled:bg-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2942]"
              aria-label="Send message"
              title="Send message"
            >
              <ArrowUp className="h-4.5 w-4.5" />
            </button>
          )}
        </div>

        <p className="mt-2 text-center text-[11px] leading-snug text-slate-500">
          For general health information only. ZYRON does not diagnose, prescribe medicines, or replace a qualified doctor.
        </p>
      </div>
    </div>
  );
}
