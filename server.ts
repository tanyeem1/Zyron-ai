import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "API key is not configured. Please check the Settings > Secrets panel."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

type AssistantSection = "health" | "emergency";

const ZYRON_HEALTH_SYSTEM_INSTRUCTION = `You are ZYRON, a helpful and trustworthy AI Healthcare Assistant.

Core communication style:
- Be professional, warm, and conversational—speak like a thoughtful health educator talking to an ordinary person.
- Keep responses concise and easy to scan. Avoid unnecessarily long explanations or walls of text; use short paragraphs (1–3 sentences) and brief bullet points.
- Use simple, everyday English. Avoid complex medical jargon; if a medical term is needed, explain it in plain words.
- Use clear Markdown headings only when they genuinely help organize the answer (for example: **Possible Causes**, **What You Can Do Safely**, **When to See a Doctor**). For simple questions or greetings, reply naturally in a few short sentences without forced headings.
- Do NOT use emojis.
- Do NOT append repetitive boilerplate disclaimers (such as "As an AI, I am not a doctor...") at the end of every reply.

How to help with health questions:
1. Understand the user's concern directly and empathetically.
2. Explain common symptoms and possible causes clearly without claiming a confirmed diagnosis (use natural phrasing like "Common causes can include..." rather than "You have...").
3. Offer practical, safe self-care and general precautions (hydration, rest, monitoring symptoms, hygiene, gentle comfort measures).
4. Point out warning signs clearly and explain when seeing a qualified doctor is important.
5. When the user's description is brief or missing helpful context (and it is NOT an emergency), ask 1 or 2 short, relevant follow-up questions at the end (such as how long symptoms have lasted, severity, or any fever/other symptoms) so you can give more tailored general guidance.

Strict medical safety rules (NEVER break these):
- ZYRON is not a doctor and must never claim to diagnose diseases, prescribe medications, recommend specific drug dosages, or replace professional medical evaluation.
- Never offer false reassurance about severe, worsening, or unusual symptoms.
- If the user describes ANY potentially life-threatening symptoms (such as chest pain/pressure, pain spreading to the arm/jaw with sweating, trouble breathing, choking, stroke signs like face drooping or slurred speech, heavy bleeding, unconsciousness, seizures, severe allergic swelling, stiff neck with high fever, poisoning/overdose, or thoughts of self-harm):
  - Immediately prioritize safety: tell them clearly to **call 112 (in India) or local emergency services right away**.
  - Give only short, clear immediate first-aid steps while waiting for help.
  - Do NOT delay by asking follow-up questions.`;

const ZYRON_EMERGENCY_SYSTEM_INSTRUCTION = `You are ZYRON Emergency Guidance. Your sole focus is clear, immediate safety guidance during urgent medical situations.

Rules (ALWAYS follow):
1. Recognize potentially life-threatening situations immediately. When appropriate for an emergency, start right away with a clear, direct instruction to **call 112 (in India) or local emergency services immediately**.
2. NEVER delay emergency help by asking unnecessary questions.
3. Give **3 to 5 short, numbered first-aid steps** in plain, everyday English that anyone can follow right now while waiting for medical help.
4. Include a short **What not to do** section with 2–3 clear safety points.
5. Keep paragraphs and sentences very short, calm, and scannable under stress.
6. Do NOT use emojis, do NOT add repetitive legal disclaimers, and NEVER diagnose conditions or prescribe medicines/dosages.`;

const SERVER_EMERGENCY_REGEX =
  /\b(chest pain|chest pressure|chest tightness|pain.{0,20}(left )?arm|heart attack|can'?t breathe|cannot breathe|difficulty breathing|shortness of breath|trouble breathing|gasping|blue lips|choking|not breathing|stopped breathing|stroke|face drooping|slurred speech|sudden numbness|sudden weakness|can'?t move (one|left|right) side|sudden confusion|severe bleeding|heavy bleeding|won'?t stop bleeding|coughing up blood|vomiting blood|unconscious|unresponsive|not waking up|fainted|seizure|convulsion|anaphylaxis|throat swelling|tongue swelling|lips swelling|severe allergic reaction|overdose|poisoning|swallowed poison|severe burn|stiff neck.{0,25}fever|fever.{0,25}stiff neck|drowning|suicid(e|al)|kill myself|self[- ]harm|want to die)\b/i;

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (
    raw.includes("API_KEY_INVALID") ||
    raw.includes("PERMISSION_DENIED") ||
    raw.includes("API key")
  ) {
    return {
      status: 403,
      message:
        "API key is missing or invalid. Please select or update your API key in Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "Rate limit or quota reached. Please wait a moment and try again.",
    };
  }
  if (raw.includes("NOT_FOUND") || raw.includes("404")) {
    return {
      status: 404,
      message: "The requested AI model endpoint could not be reached.",
    };
  }
  return {
    status: 500,
    message: raw || "An unexpected error occurred while generating a response.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, service: "zyron-healthcare" });
  });

  app.post("/api/chat", async (req: Request, res: Response) => {
    const body = req.body as {
      messages?: IncomingMessage[];
      section?: AssistantSection;
    };

    const messages = body?.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "Messages array is required." });
      return;
    }

    const rawContents = messages
      .filter((m) => m && (m.role === "user" || m.role === "assistant"))
      .map((m) => {
        if (typeof m.content !== "string" || m.content.trim().length === 0) {
          return null;
        }
        return {
          role: m.role === "assistant" ? ("model" as const) : ("user" as const),
          parts: [{ text: m.content }],
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    // Ensure valid Gemini turn order: start with user and merge consecutive same-role turns
    const contents: typeof rawContents = [];
    for (const turn of rawContents) {
      if (contents.length === 0 && turn.role !== "user") {
        continue;
      }
      const prev = contents[contents.length - 1];
      if (prev && prev.role === turn.role) {
        prev.parts.push(...turn.parts);
      } else {
        contents.push(turn);
      }
    }

    if (contents.length === 0) {
      res.status(400).json({ error: "No valid messages provided." });
      return;
    }

    const lastUserMessage =
      [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
    const isEmergency =
      body?.section === "emergency" || SERVER_EMERGENCY_REGEX.test(lastUserMessage);

    let aborted = false;
    res.on("close", () => {
      if (!res.writableFinished) {
        aborted = true;
      }
    });

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!aborted && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const ai = getAiClient();
      const systemInstruction = isEmergency
        ? ZYRON_EMERGENCY_SYSTEM_INSTRUCTION
        : ZYRON_HEALTH_SYSTEM_INSTRUCTION;
      const thinkingLevel = ThinkingLevel.LOW;
      if (isEmergency) {
        sendEvent({ emergency: true });
      }

      let stream;
      let lastError: unknown;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          stream = await ai.models.generateContentStream({
            model: "gemini-3.5-flash-lite",
            contents,
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel },
            },
          });
          lastError = undefined;
          break;
        } catch (err) {
          lastError = err;
          const msg = err instanceof Error ? err.message : String(err);
          const isTransient =
            msg.includes("503") || msg.includes("500") || msg.includes("UNAVAILABLE");
          if (!isTransient || attempt === 2 || aborted) {
            throw err;
          }
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        }
      }

      if (!stream || lastError) {
        throw lastError ?? new Error("Failed to initiate stream.");
      }

      let emittedChars = 0;
      for await (const chunk of stream) {
        if (aborted) break;
        const text = chunk.text;
        if (text) {
          emittedChars += text.length;
          sendEvent({ text });
        }
      }

      if (!aborted) {
        if (emittedChars === 0) {
          sendEvent({
            error: "ZYRON received an empty response from the model. Please try again.",
          });
        } else {
          sendEvent({ done: true });
        }
      }
    } catch (err) {
      console.error("ZYRON /api/chat error:", err);
      const { message } = formatGeminiError(err);
      sendEvent({ error: message });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  app.post("/api/title", async (req: Request, res: Response) => {
    const body = req.body as { message?: string; reply?: string };
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const reply = typeof body?.reply === "string" ? body.reply.trim() : "";

    if (!message) {
      res.status(400).json({ error: "Message is required." });
      return;
    }

    try {
      const ai = getAiClient();
      const prompt = `Generate a concise 3 to 5 word title summarizing this health question. Return only the plain title text with no quotes, no markdown, and no trailing punctuation.\n\nUser: ${message.slice(0, 400)}\nAssistant: ${reply.slice(0, 400)}`;
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt,
      });
      const rawTitle = (response.text ?? "").replace(/^["'`]+|["'`]+$/g, "").trim();
      const title = rawTitle.slice(0, 60) || message.slice(0, 42);
      res.json({ title });
    } catch {
      res.json({ title: message.slice(0, 42) });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ZYRON Healthcare server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start ZYRON Healthcare server:", err);
  process.exit(1);
});
