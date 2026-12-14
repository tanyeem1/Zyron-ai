import { useState, useEffect, useRef, useCallback } from "react";
import {
  Menu,
  PanelLeftOpen,
  Plus,
  ArrowDown,
  Stethoscope,
  PhoneCall,
} from "lucide-react";
import type {
  AssistantSection,
  ChatMessage,
  Conversation,
} from "./types/chat";
import { Sidebar } from "./components/Sidebar";
import { WelcomeCanvas } from "./components/WelcomeCanvas";
import { MessageItem } from "./components/MessageItem";
import { ChatComposer } from "./components/ChatComposer";
import { EmergencyGuidanceView } from "./components/EmergencyGuidanceView";
import { ZyronLogo } from "./components/ZyronLogo";
import { detectEmergencySymptoms } from "./utils/emergencyDetector";

const STORAGE_CONVS_KEY = "zyron-health-conversations-v1";

function loadInitialConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_CONVS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((conv: Conversation) => ({
      ...conv,
      messages: Array.isArray(conv.messages)
        ? conv.messages.filter(
            (m) =>
              m.role === "user" ||
              Boolean(m.error) ||
              (typeof m.content === "string" && m.content.trim().length > 0)
          )
        : [],
    }));
  } catch {
    return [];
  }
}

function saveConversationsSafely(convs: Conversation[]) {
  try {
    localStorage.setItem(
      STORAGE_CONVS_KEY,
      JSON.stringify(convs.slice(0, 60))
    );
  } catch {
    // Ignore quota errors gracefully
  }
}

export default function App() {
  const [activeSection, setActiveSection] =
    useState<AssistantSection>("health");
  const [conversations, setConversations] = useState<Conversation[]>(
    loadInitialConversations
  );
  const [activeId, setActiveId] = useState<string | null>(() => {
    const initial = loadInitialConversations();
    return initial.length > 0 ? initial[0].id : null;
  });

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [streamingConvId, setStreamingConvId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const isSubmittingRef = useRef(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const composerTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const autoScrollEnabledRef = useRef(true);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? null;
  const isStreaming = streamingConvId !== null;

  useEffect(() => {
    saveConversationsSafely(conversations);
  }, [conversations]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight;
    const isNearBottom = distanceFromBottom < 120;
    autoScrollEnabledRef.current = isNearBottom;
    setShowScrollBottom(distanceFromBottom > 240);
  };

  useEffect(() => {
    if (autoScrollEnabledRef.current && activeSection === "health") {
      scrollToBottom("auto");
    }
  }, [activeConversation?.messages, activeSection, scrollToBottom]);

  const handleNewChat = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setStreamingConvId(null);
    }
    isSubmittingRef.current = false;
    setActiveSection("health");
    setActiveId(null);
    setShowScrollBottom(false);
  }, []);

  const handleSelectChat = (id: string) => {
    if (
      abortControllerRef.current &&
      streamingConvId &&
      streamingConvId !== id
    ) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setStreamingConvId(null);
      isSubmittingRef.current = false;
    }
    setActiveSection("health");
    setActiveId(id);
    autoScrollEnabledRef.current = true;
    setTimeout(() => scrollToBottom("auto"), 0);
  };

  const handleRenameChat = (id: string, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title } : c))
    );
  };

  const handleDeleteChat = (id: string) => {
    if (streamingConvId === id && abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setStreamingConvId(null);
      isSubmittingRef.current = false;
    }
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (activeId === id) {
        setActiveId(next.length > 0 ? next[0].id : null);
      }
      return next;
    });
  };

  const handleClearAll = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setStreamingConvId(null);
    }
    isSubmittingRef.current = false;
    setConversations([]);
    setActiveId(null);
  };

  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    isSubmittingRef.current = false;
    setStreamingConvId(null);
  };

  const fetchTitleForConversation = async (
    convId: string,
    firstUserPrompt: string,
    firstReply: string
  ) => {
    try {
      const res = await fetch("/api/title", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: firstUserPrompt,
          reply: firstReply,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { title?: string };
      if (data.title) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId ? { ...c, title: data.title! } : c
          )
        );
      }
    } catch {
      // Keep fallback title on failure
    }
  };

  const streamAssistantReply = async (
    convId: string,
    historyMessages: ChatMessage[],
    assistantMessageId: string,
    shouldAutoTitle: boolean,
    firstUserPrompt: string
  ) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setStreamingConvId(convId);
    autoScrollEnabledRef.current = true;

    const apiMessages = historyMessages
      .filter((m) => !m.error && m.content.trim().length > 0)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    let accumulated = "";

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          section: "health",
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const errData = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(
          errData.error || `Request failed with status ${response.status}`
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const eventChunk of events) {
          const lines = eventChunk.split("\n");
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;

            let parsed: {
              text?: string;
              error?: string;
              done?: boolean;
              emergency?: boolean;
            };
            try {
              parsed = JSON.parse(jsonStr);
            } catch {
              continue;
            }

            if (parsed.error) {
              throw new Error(parsed.error);
            }

            if (parsed.emergency) {
              setConversations((prev) =>
                prev.map((c) => {
                  if (c.id !== convId) return c;
                  return {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMessageId
                        ? { ...m, isEmergencyFlagged: true }
                        : m
                    ),
                  };
                })
              );
            }

            if (parsed.text) {
              accumulated += parsed.text;
              const currentText = accumulated;
              setConversations((prev) =>
                prev.map((c) => {
                  if (c.id !== convId) return c;
                  return {
                    ...c,
                    updatedAt: Date.now(),
                    messages: c.messages.map((m) =>
                      m.id === assistantMessageId
                        ? { ...m, content: currentText }
                        : m
                    ),
                  };
                })
              );
            }
          }
        }
      }

      if (!accumulated.trim()) {
        throw new Error(
          "No response was received from ZYRON. Please try again."
        );
      }

      if (shouldAutoTitle && accumulated.trim()) {
        void fetchTitleForConversation(convId, firstUserPrompt, accumulated);
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        if (!accumulated.trim()) {
          setConversations((prev) =>
            prev.map((c) =>
              c.id === convId
                ? {
                    ...c,
                    messages: c.messages.filter(
                      (m) => m.id !== assistantMessageId
                    ),
                  }
                : c
            )
          );
        } else if (shouldAutoTitle) {
          void fetchTitleForConversation(convId, firstUserPrompt, accumulated);
        }
        return;
      }

      const errorMessage =
        err instanceof Error ? err.message : "Failed to generate a response.";

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convId) return c;
          return {
            ...c,
            messages: c.messages.map((m) =>
              m.id === assistantMessageId
                ? { ...m, error: errorMessage }
                : m
            ),
          };
        })
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      isSubmittingRef.current = false;
      setStreamingConvId((prev) => (prev === convId ? null : prev));
    }
  };

  const handleSend = (text: string) => {
    if (isSubmittingRef.current || isStreaming) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    isSubmittingRef.current = true;
    const now = Date.now();
    const emergencyCheck = detectEmergencySymptoms(trimmed);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
      createdAt: now,
    };

    const assistantMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      createdAt: now + 1,
      isEmergencyFlagged: emergencyCheck.isEmergency,
    };

    const fallbackTitle = trimmed.slice(0, 44) || "Health question";

    if (!activeConversation) {
      const newConvId = crypto.randomUUID();
      const newConv: Conversation = {
        id: newConvId,
        title: fallbackTitle,
        createdAt: now,
        updatedAt: now,
        messages: [userMsg, assistantMsg],
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveId(newConvId);
      void streamAssistantReply(
        newConvId,
        [userMsg],
        assistantMsg.id,
        true,
        trimmed
      );
    } else {
      const convId = activeConversation.id;
      const updatedHistory = [...activeConversation.messages, userMsg];
      const isFirstTurn = activeConversation.messages.length === 0;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                updatedAt: now,
                messages: [...c.messages, userMsg, assistantMsg],
              }
            : c
        )
      );
      void streamAssistantReply(
        convId,
        updatedHistory,
        assistantMsg.id,
        isFirstTurn,
        trimmed
      );
    }
  };

  const handleRegenerate = () => {
    if (!activeConversation || isSubmittingRef.current || isStreaming) return;
    const msgs = activeConversation.messages;
    if (msgs.length === 0) return;

    isSubmittingRef.current = true;
    const lastMsg = msgs[msgs.length - 1];
    const baseHistory =
      lastMsg.role === "assistant" ? msgs.slice(0, -1) : msgs;

    if (baseHistory.length === 0) {
      isSubmittingRef.current = false;
      return;
    }

    const lastUserMsg = [...baseHistory]
      .reverse()
      .find((m) => m.role === "user");
    const emergencyCheck = detectEmergencySymptoms(lastUserMsg?.content || "");

    const newAssistantMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      createdAt: Date.now(),
      isEmergencyFlagged: emergencyCheck.isEmergency,
    };

    const convId = activeConversation.id;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              updatedAt: Date.now(),
              messages: [...baseHistory, newAssistantMsg],
            }
          : c
      )
    );

    const firstUser = baseHistory.find((m) => m.role === "user");
    void streamAssistantReply(
      convId,
      baseHistory,
      newAssistantMsg.id,
      false,
      firstUser?.content || ""
    );
  };

  const lastAssistantId = (() => {
    if (!activeConversation) return null;
    for (let i = activeConversation.messages.length - 1; i >= 0; i--) {
      if (activeConversation.messages[i].role === "assistant") {
        return activeConversation.messages[i].id;
      }
    }
    return null;
  })();

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-white text-slate-900">
      {/* Sidebar (Desktop collapsible + Mobile drawer) */}
      {(isDesktopSidebarOpen || isMobileSidebarOpen) && (
        <Sidebar
          conversations={conversations}
          activeId={activeId}
          activeSection={activeSection}
          isOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onCollapseDesktop={() => setIsDesktopSidebarOpen(false)}
          onSelectSection={setActiveSection}
          onNewChat={handleNewChat}
          onSelectChat={handleSelectChat}
          onRenameChat={handleRenameChat}
          onDeleteChat={handleDeleteChat}
          onClearAll={handleClearAll}
        />
      )}

      {/* Main Content */}
      <div className="relative flex min-w-0 flex-1 flex-col bg-white">
        {/* Clean Clinical Top Header */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="inline-flex md:hidden h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-[#F7F8FA] hover:text-[#0F2942]"
              aria-label="Open menu and chat history"
            >
              <Menu className="h-5 w-5" />
            </button>

            {!isDesktopSidebarOpen && (
              <button
                type="button"
                onClick={() => setIsDesktopSidebarOpen(true)}
                className="hidden md:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-[#F7F8FA] hover:text-[#0F2942]"
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}

            {/* Small ZYRON Logo & Name */}
            <button
              type="button"
              onClick={handleNewChat}
              className={`flex items-center gap-2 text-left rounded-md ${
                isDesktopSidebarOpen ? "md:hidden" : ""
              }`}
            >
              <ZyronLogo size={22} className="shrink-0" />
              <span className="font-display text-sm font-bold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0">
                ZYRON
              </span>
            </button>

            {isDesktopSidebarOpen && activeConversation && activeSection === "health" && (
              <span className="hidden md:inline truncate text-sm font-medium text-slate-600">
                {activeConversation.title}
              </span>
            )}
          </div>

          {/* Simple Desktop Navigation + Mobile New Chat */}
          <div className="flex items-center gap-2 shrink-0">
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-1"
            >
              <button
                type="button"
                onClick={() => setActiveSection("health")}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeSection === "health"
                    ? "bg-[#F3F5F7] text-[#0F2942]"
                    : "text-slate-600 hover:bg-[#F7F8FA] hover:text-[#0F2942]"
                }`}
              >
                <Stethoscope className="h-3.5 w-3.5 text-[#0F766E]" />
                <span>Health Assistant</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection("emergency")}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeSection === "emergency"
                    ? "bg-[#C81E1E] text-white"
                    : "text-[#C81E1E] hover:bg-red-50"
                }`}
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>Emergency Guidance</span>
              </button>
            </nav>

            {activeSection === "health" && (
              <button
                type="button"
                onClick={handleNewChat}
                className="inline-flex h-11 md:h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0F2942] transition-colors hover:bg-[#F7F8FA] whitespace-nowrap shrink-0"
                aria-label="New chat"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">New chat</span>
              </button>
            )}
          </div>
        </header>

        {/* Accessible Mobile Section Navigation Bar */}
        <nav
          aria-label="Mobile section switcher"
          className="grid grid-cols-2 border-b border-slate-200 bg-[#F7F8FA] md:hidden shrink-0"
        >
          <button
            type="button"
            onClick={() => setActiveSection("health")}
            className={`flex min-h-[44px] items-center justify-center gap-2 border-b-2 px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeSection === "health"
                ? "border-[#0F2942] bg-white text-[#0F2942]"
                : "border-transparent text-slate-600"
            }`}
          >
            <Stethoscope className="h-4 w-4 text-[#0F766E] shrink-0" />
            <span>Health Assistant</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("emergency")}
            className={`flex min-h-[44px] items-center justify-center gap-2 border-b-2 px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeSection === "emergency"
                ? "border-[#C81E1E] bg-red-50 text-[#C81E1E]"
                : "border-transparent text-[#C81E1E]"
            }`}
          >
            <PhoneCall className="h-4 w-4 shrink-0" />
            <span>Emergency Guidance</span>
          </button>
        </nav>

        {/* Active Section */}
        {activeSection === "emergency" ? (
          <EmergencyGuidanceView />
        ) : (
          <>
            <div
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="zyron-scroll relative flex-1 overflow-y-auto"
            >
              {!activeConversation ||
              activeConversation.messages.length === 0 ? (
                <div className="flex min-h-full flex-col">
                  <WelcomeCanvas
                    onOpenEmergency={() => setActiveSection("emergency")}
                    onFocusComposer={() => composerTextareaRef.current?.focus()}
                  />
                </div>
              ) : (
                <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
                  {activeConversation.messages.map((msg) => (
                    <MessageItem
                      key={msg.id}
                      message={msg}
                      isStreaming={
                        streamingConvId === activeConversation.id &&
                        msg.id === lastAssistantId
                      }
                      isLatestAssistant={msg.id === lastAssistantId}
                      onRegenerate={handleRegenerate}
                      onOpenEmergencySection={() =>
                        setActiveSection("emergency")
                      }
                    />
                  ))}
                  <div className="h-2" aria-hidden="true" />
                </div>
              )}
            </div>

            {showScrollBottom && activeConversation && (
              <div className="pointer-events-none absolute right-0 bottom-28 left-0 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    autoScrollEnabledRef.current = true;
                    scrollToBottom("smooth");
                  }}
                  className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0F2942] shadow-sm hover:bg-[#F7F8FA]"
                  aria-label="Scroll to latest message"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>
            )}

            <ChatComposer
              isStreaming={isStreaming}
              onSend={handleSend}
              onStop={handleStopStreaming}
              textareaRef={composerTextareaRef}
            />
          </>
        )}
      </div>
    </div>
  );
}
