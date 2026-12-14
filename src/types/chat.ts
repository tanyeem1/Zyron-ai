export type ThemeMode = "dark" | "light";

export type AssistantSection = "health" | "emergency";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  error?: string;
  isEmergencyFlagged?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}
