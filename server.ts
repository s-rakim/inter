import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function getProviderStatuses() {
  return [
    {
      id: "gemini",
      name: "Google Gemini (Server .env)",
      envVar: "GEMINI_API_KEY",
      configuredOnServer: Boolean(
        process.env.GEMINI_API_KEY?.trim() &&
          process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"
      ),
      supportsBrowserKey: false,
      models: [
        { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen (Server .env)" },
        { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite (Server .env)" },
      ],
    },
    {
      id: "openrouter",
      name: "OpenRouter (Gemini & Multi-Model)",
      envVar: "OPENROUTER_API_KEY",
      configuredOnServer: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
      supportsBrowserKey: true,
      models: [
        { id: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash (via OpenRouter)" },
        { id: "google/gemini-2.5-pro", label: "Gemini 2.5 Pro (via OpenRouter)" },
        { id: "google/gemini-2.0-flash-001", label: "Gemini 2.0 Flash (via OpenRouter)" },
        { id: "anthropic/claude-sonnet-4", label: "Claude Sonnet 4 (via OpenRouter)" },
        { id: "openai/gpt-4o", label: "GPT-4o (via OpenRouter)" },
        { id: "openai/gpt-4o-mini", label: "GPT-4o Mini (via OpenRouter)" },
      ],
    },
    {
      id: "openai",
      name: "OpenAI",
      envVar: "OPENAI_API_KEY",
      configuredOnServer: Boolean(process.env.OPENAI_API_KEY?.trim()),
      supportsBrowserKey: true,
      models: [
        { id: "gpt-4o", label: "GPT-4o (Multimodal)" },
        { id: "gpt-4o-mini", label: "GPT-4o Mini (Fast)" },
      ],
    },
    {
      id: "anthropic",
      name: "Anthropic Claude",
      envVar: "ANTHROPIC_API_KEY",
      configuredOnServer: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
      supportsBrowserKey: true,
      models: [
        { id: "claude-sonnet-4-20250514", label: "Claude Sonnet 4" },
        { id: "claude-3-5-haiku-latest", label: "Claude 3.5 Haiku" },
      ],
    },
  ];
}

interface TranscriptLineInput {
  speaker: string;
  text: string;
  timestamp: string;
}

interface AssistRequestBody {
  prompt?: string;
  actionType?: string;
  transcript?: TranscriptLineInput[];
  playbook?: {
    title?: string;
    systemPrompt?: string;
    knowledgeBase?: string;
  };
  screenContextText?: string;
  screenImageBase64?: string;
  screenMimeType?: string;
  provider?: "gemini" | "openai" | "anthropic" | "openrouter";
  model?: string;
  thinkingLevel?: "low" | "medium" | "high";
}

function buildSystemInstruction(body: AssistRequestBody): string {
  const playbookTitle = body.playbook?.title || "General Meeting Assistant";
  const customPrompt =
    body.playbook?.systemPrompt ||
    "Help the user respond clearly, concisely, and persuasively during live calls.";
  const knowledgeBase = body.playbook?.knowledgeBase?.trim();

  return [
    "You are Cluely, an invisible real-time AI meeting assistant displayed in a compact floating HUD and sidebar chat during a live call.",
    "RULES:",
    "1. Be extraordinarily concise and immediately speakable. No throat-clearing, no disclaimers, no generic intros.",
    "2. Lead with the exact suggested response or direct answer in crisp bullet points or 1-2 short paragraphs.",
    "3. If a screen image or screen context is attached, inspect the numbers, UI, code, or slide details directly and reference concrete specifics.",
    "4. Tailor every word to the active Playbook and Knowledge Base below.",
    "",
    `ACTIVE PLAYBOOK: ${playbookTitle}`,
    `GUIDANCE: ${customPrompt}`,
    knowledgeBase ? `KNOWLEDGE BASE:\n${knowledgeBase}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function buildUserContextPrompt(body: AssistRequestBody): string {
  const transcriptLines = (body.transcript || [])
    .slice(-18)
    .map((line) => `[${line.timestamp}] ${line.speaker}: ${line.text}`)
    .join("\n");

  const actionPrompts: Record<string, string> = {
    what_to_say:
      "What should I say next? Give me 1 direct, natural response I can say out loud right now, followed by 2 crisp supporting talking points.",
    follow_ups:
      "Suggest 3 sharp, non-obvious follow-up questions I can ask right now to move the conversation forward.",
    fact_check:
      "Inspect the current screen content and recent conversation claims. Flag any factual inaccuracies, missing caveats, or key numbers to highlight.",
    handle_objection:
      "Identify the main concern or objection raised and give me a calm, concrete, non-defensive way to address it immediately.",
    summarize:
      "Give a tight 3-bullet live status summary of what has been agreed, open questions, and the immediate next step.",
  };

  const taskText =
    body.prompt?.trim() ||
    (body.actionType && actionPrompts[body.actionType]) ||
    actionPrompts.what_to_say;

  return [
    body.screenContextText
      ? `CURRENT SCREEN / SLIDE CONTEXT:\n${body.screenContextText}\n`
      : "",
    transcriptLines
      ? `RECENT LIVE TRANSCRIPT:\n${transcriptLines}\n`
      : "RECENT LIVE TRANSCRIPT:\n(No spoken transcript lines yet.)\n",
    `USER REQUEST:\n${taskText}`,
  ]
    .filter(Boolean)
    .join("\n");
}

async function handleOpenAICompatibleStream(
  url: string,
  apiKey: string,
  model: string,
  systemInstruction: string,
  userText: string,
  imageBase64: string | undefined,
  imageMimeType: string | undefined,
  res: express.Response,
  extraHeaders: Record<string, string> = {}
) {
  const userContent: Array<Record<string, unknown>> = [
    { type: "text", text: userText },
  ];
  if (imageBase64) {
    userContent.unshift({
      type: "image_url",
      image_url: {
        url: `data:${imageMimeType || "image/jpeg"};base64,${imageBase64}`,
      },
    });
  }

  const upstream = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model,
      stream: true,
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: userContent },
      ],
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const errText = await upstream.text().catch(() => upstream.statusText);
    throw new Error(`Provider error (${upstream.status}): ${errText}`);
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const parsed = JSON.parse(payload);
        const delta = parsed?.choices?.[0]?.delta?.content;
        if (typeof delta === "string" && delta.length > 0) {
          res.write(`data: ${JSON.stringify({ text: delta })}\n\n`);
        }
      } catch {
        // Ignore partial SSE chunks
      }
    }
  }
}

async function handleAnthropicStream(
  apiKey: string,
  model: string,
  systemInstruction: string,
  userText: string,
  imageBase64: string | undefined,
  imageMimeType: string | undefined,
  res: express.Response
) {
  const content: Array<Record<string, unknown>> = [];
  if (imageBase64) {
    content.push({
      type: "image",
      source: {
        type: "base64",
        media_type: imageMimeType || "image/jpeg",
        data: imageBase64,
      },
    });
  }
  content.push({ type: "text", text: userText });

  const upstream = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      stream: true,
      system: systemInstruction,
      messages: [{ role: "user", content }],
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const errText = await upstream.text().catch(() => upstream.statusText);
    throw new Error(`Anthropic error (${upstream.status}): ${errText}`);
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      try {
        const parsed = JSON.parse(trimmed.slice(5).trim());
        if (
          parsed?.type === "content_block_delta" &&
          parsed?.delta?.type === "text_delta" &&
          typeof parsed.delta.text === "string"
        ) {
          res.write(`data: ${JSON.stringify({ text: parsed.delta.text })}\n\n`);
        }
      } catch {
        // Ignore non-JSON lines
      }
    }
  }
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "12mb" }));

  app.get("/api/providers", (_req, res) => {
    res.json({ providers: getProviderStatuses() });
  });

  app.post("/api/copilot/assist", async (req, res) => {
    const body = (req.body || {}) as AssistRequestBody;
    const provider = body.provider || "gemini";
    const systemInstruction = buildSystemInstruction(body);
    const userText = buildUserContextPrompt(body);
    const headerApiKey = req.header("x-provider-api-key")?.trim();

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    try {
      if (provider === "gemini") {
        const ai = getGeminiClient();
        if (!ai) {
          res.write(
            `data: ${JSON.stringify({
              error:
                "Built-in Gemini is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets or select a custom OpenAI/Anthropic/OpenRouter key in Settings.",
            })}\n\n`
          );
          res.end();
          return;
        }

        const allowedModels = new Set([
          "gemini-4-hydrogen",
          "gemini-3.5-flash-lite",
        ]);
        const selectedModel = allowedModels.has(body.model || "")
          ? (body.model as string)
          : "gemini-4-hydrogen";

        const thinkingLevel =
          body.thinkingLevel === "high" || body.thinkingLevel === "medium"
            ? body.thinkingLevel
            : "low";

        const inputBlocks: Array<
          | { type: "text"; text: string }
          | { type: "image"; mime_type: string; data: string }
        > = [];

        if (body.screenImageBase64) {
          inputBlocks.push({
            type: "image",
            mime_type: body.screenMimeType || "image/jpeg",
            data: body.screenImageBase64,
          });
        }
        inputBlocks.push({ type: "text", text: userText });

        const stream = await ai.interactions.create({
          model: selectedModel,
          input: inputBlocks,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: thinkingLevel,
          },
          stream: true,
          store: false,
        });

        for await (const event of stream) {
          if (
            event.event_type === "step.delta" &&
            event.delta?.type === "text" &&
            event.delta.text
          ) {
            res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
          }
        }
      } else if (provider === "openai") {
        const key = headerApiKey || process.env.OPENAI_API_KEY?.trim();
        if (!key) {
          throw new Error(
            "OpenAI API key missing. Open Settings to add your custom OpenAI key, or switch back to Built-in Gemini."
          );
        }
        await handleOpenAICompatibleStream(
          "https://api.openai.com/v1/chat/completions",
          key,
          body.model || "gpt-4o-mini",
          systemInstruction,
          userText,
          body.screenImageBase64,
          body.screenMimeType,
          res
        );
      } else if (provider === "openrouter") {
        const key = headerApiKey || process.env.OPENROUTER_API_KEY?.trim();
        if (!key) {
          throw new Error(
            "OpenRouter API key missing. Open Settings to add your custom OpenRouter key, or switch back to Built-in Gemini."
          );
        }
        await handleOpenAICompatibleStream(
          "https://openrouter.ai/api/v1/chat/completions",
          key,
          body.model || "google/gemini-2.5-flash",
          systemInstruction,
          userText,
          body.screenImageBase64,
          body.screenMimeType,
          res,
          { "HTTP-Referer": process.env.APP_URL || "http://localhost:3000" }
        );
      } else if (provider === "anthropic") {
        const key = headerApiKey || process.env.ANTHROPIC_API_KEY?.trim();
        if (!key) {
          throw new Error(
            "Anthropic API key missing. Open Settings to add your custom Anthropic key, or switch back to Built-in Gemini."
          );
        }
        await handleAnthropicStream(
          key,
          body.model || "claude-sonnet-4-20250514",
          systemInstruction,
          userText,
          body.screenImageBase64,
          body.screenMimeType,
          res
        );
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unexpected server error.";
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.end();
    }
  });

  app.post("/api/copilot/recap", async (req, res) => {
    try {
      const { transcript = [], playbook } = req.body as AssistRequestBody;
      if (!transcript.length) {
        res.status(400).json({
          error: "Add or capture at least one transcript line before generating a recap.",
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            "Built-in Gemini is not configured on the server. Check Settings > Secrets.",
        });
        return;
      }

      const formattedTranscript = transcript
        .map((line) => `[${line.timestamp}] ${line.speaker}: ${line.text}`)
        .join("\n");

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: `Meeting Playbook: ${playbook?.title || "General Meeting"}\n\nTranscript:\n${formattedTranscript}\n\nGenerate a structured post-call recap.`,
        system_instruction:
          "You generate crisp, executive-ready post-meeting recaps, decisions, action items, and follow-up emails grounded strictly in the transcript.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              summary: {
                type: "string",
                description: "Concise 2-3 sentence executive summary of the meeting.",
              },
              keyDecisions: {
                type: "array",
                items: { type: "string" },
                description: "Concrete decisions or agreements reached.",
              },
              actionItems: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    owner: { type: "string" },
                    task: { type: "string" },
                    priority: { type: "string" },
                  },
                  required: ["owner", "task", "priority"],
                },
              },
              followUpEmail: {
                type: "string",
                description: "Ready-to-send concise follow-up email with subject line.",
              },
            },
            required: ["summary", "keyDecisions", "actionItems", "followUpEmail"],
          },
        },
      });

      const raw = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to generate meeting recap.";
      res.status(500).json({ error: message });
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
    const distPath =
      process.env.APP_DIST_DIR ||
      (fs.existsSync(path.resolve(__dirname, "dist"))
        ? path.resolve(__dirname, "dist")
        : path.resolve(__dirname, "../dist"));
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Cluely Open Server listening on http://localhost:${PORT}`);
  });
}

startServer();
