import { useState, useMemo, type KeyboardEvent } from "react";
import {
  Plus,
  Search,
  MessageSquare,
  Pencil,
  Trash2,
  Check,
  X,
  PanelLeftClose,
  Stethoscope,
  PhoneCall,
} from "lucide-react";
import type { AssistantSection, Conversation } from "../types/chat";
import { ZyronLogo } from "./ZyronLogo";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  activeSection: AssistantSection;
  isOpen: boolean;
  onCloseMobile: () => void;
  onCollapseDesktop: () => void;
  onSelectSection: (section: AssistantSection) => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onDeleteChat: (id: string) => void;
  onClearAll: () => void;
}

interface GroupedConversations {
  label: string;
  items: Conversation[];
}

function groupConversationsByDate(items: Conversation[]): GroupedConversations[] {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOfWeek = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const today: Conversation[] = [];
  const yesterday: Conversation[] = [];
  const week: Conversation[] = [];
  const older: Conversation[] = [];

  for (const conv of items) {
    if (conv.updatedAt >= startOfToday) {
      today.push(conv);
    } else if (conv.updatedAt >= startOfYesterday) {
      yesterday.push(conv);
    } else if (conv.updatedAt >= startOfWeek) {
      week.push(conv);
    } else {
      older.push(conv);
    }
  }

  const groups: GroupedConversations[] = [];
  if (today.length) groups.push({ label: "Today", items: today });
  if (yesterday.length) groups.push({ label: "Yesterday", items: yesterday });
  if (week.length) groups.push({ label: "Previous 7 days", items: week });
  if (older.length) groups.push({ label: "Older", items: older });
  return groups;
}

export function Sidebar({
  conversations,
  activeId,
  activeSection,
  isOpen,
  onCloseMobile,
  onCollapseDesktop,
  onSelectSection,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
  onClearAll,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [conversations, searchQuery]);

  const groups = useMemo(
    () => groupConversationsByDate(filteredConversations),
    [filteredConversations]
  );

  const startRename = (conv: Conversation) => {
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const commitRename = (id: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      onRenameChat(id, trimmed);
    }
    setEditingId(null);
  };

  const handleRenameKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    id: string
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitRename(id);
    } else if (e.key === "Escape") {
      setEditingId(null);
    }
  };

  const sidebarContent = (
    <aside
      aria-label="ZYRON navigation and chat history"
      className="flex h-full w-[268px] flex-col border-r border-slate-200 bg-[#F7F8FA]"
    >
      {/* Top bar inside sidebar */}
      <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
        <button
          type="button"
          onClick={() => {
            onSelectSection("health");
            onNewChat();
            onCloseMobile();
          }}
          className="flex items-center gap-2 text-left rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2942]"
        >
          <ZyronLogo size={22} />
          <span className="font-display text-sm font-bold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0">
            ZYRON
          </span>
        </button>

        <button
          type="button"
          onClick={onCollapseDesktop}
          className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-[#0F2942]"
          aria-label="Collapse sidebar"
          title="Collapse sidebar"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="inline-flex md:hidden h-11 w-11 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-[#0F2942]"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Sections */}
      <div className="space-y-1 border-b border-slate-200 p-3">
        <button
          type="button"
          onClick={() => {
            onSelectSection("health");
            onCloseMobile();
          }}
          className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-md border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeSection === "health"
              ? "border-slate-300 bg-white text-[#0F2942]"
              : "border-transparent text-slate-600 hover:bg-slate-200/60 hover:text-[#0F2942]"
          }`}
        >
          <Stethoscope className="h-4 w-4 text-[#0F766E] shrink-0" />
          <span>Health Assistant</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectSection("emergency");
            onCloseMobile();
          }}
          className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeSection === "emergency"
              ? "border-red-300 bg-red-50 text-[#991B1B]"
              : "border-transparent text-[#C81E1E] hover:bg-red-50"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <PhoneCall className="h-4 w-4 shrink-0" />
            <span>Emergency Guidance</span>
          </span>
          <span className="font-mono text-[11px] font-bold">112</span>
        </button>
      </div>

      {/* New Chat & Search */}
      <div className="space-y-2.5 p-3">
        <button
          type="button"
          onClick={() => {
            onSelectSection("health");
            onNewChat();
            onCloseMobile();
          }}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#163A5C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2942] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>New chat</span>
        </button>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search history..."
            aria-label="Search conversations"
            className="min-h-[38px] w-full rounded-md border border-slate-200 bg-white py-1.5 pr-8 pl-8.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* History list */}
      <div className="zyron-scroll flex-1 overflow-y-auto px-2.5 pb-2">
        {groups.length === 0 ? (
          <div className="px-3 py-6 text-center">
            <p className="text-xs font-medium text-slate-500">
              {searchQuery ? "No matching chats" : "No saved conversations"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groups.map((group) => (
              <div key={group.label}>
                <div className="px-2.5 pb-1 text-[11px] font-medium text-slate-500">
                  {group.label}
                </div>
                <ul className="space-y-0.5">
                  {group.items.map((conv) => {
                    const isActive =
                      activeSection === "health" && conv.id === activeId;
                    const isEditing = editingId === conv.id;

                    return (
                      <li key={conv.id} className="group relative">
                        {isEditing ? (
                          <div className="flex items-center gap-1 rounded-md border border-[#0F2942] bg-white px-2 py-1.5">
                            <input
                              type="text"
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onKeyDown={(e) =>
                                handleRenameKeyDown(e, conv.id)
                              }
                              autoFocus
                              className="min-w-0 flex-1 bg-transparent text-xs font-medium text-slate-900 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(conv.id)}
                              className="rounded p-1 text-[#0F766E] hover:bg-slate-100"
                              aria-label="Save title"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100"
                              aria-label="Cancel rename"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div
                            className={`flex items-center rounded-md border transition-colors ${
                              isActive
                                ? "border-slate-200 bg-white text-[#0F2942]"
                                : "border-transparent text-slate-600 hover:bg-slate-200/60 hover:text-[#0F2942]"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onSelectSection("health");
                                onSelectChat(conv.id);
                                onCloseMobile();
                              }}
                              className="flex min-h-[40px] min-w-0 flex-1 items-center gap-2 px-2.5 py-1.5 text-left rounded-md"
                            >
                              <MessageSquare
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  isActive ? "text-[#0F766E]" : "text-slate-400"
                                }`}
                              />
                              <span className="truncate text-[13px] font-medium">
                                {conv.title}
                              </span>
                            </button>

                            <div
                              className={`flex items-center gap-0.5 pr-1 transition-opacity ${
                                isActive
                                  ? "opacity-100"
                                  : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startRename(conv);
                                }}
                                className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0F2942]"
                                aria-label={`Rename ${conv.title}`}
                                title="Rename"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteChat(conv.id);
                                }}
                                className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#C81E1E]"
                                aria-label={`Delete ${conv.title}`}
                                title="Delete"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Clear history */}
      {conversations.length > 0 && (
        <div className="border-t border-slate-200 p-3">
          {confirmClear ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2">
              <span className="text-xs font-medium text-[#991B1B]">
                Clear all chats?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="rounded bg-[#C81E1E] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#B91C1C] whitespace-nowrap shrink-0"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70 whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="flex min-h-[40px] w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-[#C81E1E] whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear history</span>
            </button>
          )}
        </div>
      )}
    </aside>
  );

  return (
    <>
      <div className="hidden md:block h-full shrink-0">{sidebarContent}</div>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
