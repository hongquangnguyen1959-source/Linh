import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGenAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY_MISSING: GEMINI_API_KEY chưa được cấu hình trên máy chủ.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

type IncomingPart = {
  text?: string;
  inlineData?: { mimeType: string; data: string };
};

type IncomingContent = {
  role: string;
  parts: IncomingPart[];
};

function buildInteractionInput(contents: IncomingContent[]) {
  const blocks: Array<
    | { type: "text"; text: string }
    | { type: "image"; mime_type: string; data: string }
  > = [];

  if (!Array.isArray(contents) || contents.length === 0) {
    return "Hãy luận giải lá số Tứ Trụ Bát Tự.";
  }

  if (contents.length === 1) {
    for (const part of contents[0].parts || []) {
      if (part.inlineData?.data) {
        blocks.push({
          type: "image",
          mime_type: part.inlineData.mimeType || "image/jpeg",
          data: part.inlineData.data,
        });
      }
      if (part.text) {
        blocks.push({ type: "text", text: part.text });
      }
    }
    if (blocks.length === 1 && blocks[0].type === "text") {
      return blocks[0].text;
    }
    return blocks.length > 0 ? blocks : "Hãy luận giải lá số Tứ Trụ Bát Tự.";
  }

  // Multi-turn history: preserve images as image blocks and format prior turns cleanly
  const transcriptLines: string[] = [];
  const lastIdx = contents.length - 1;

  contents.forEach((turn, idx) => {
    const roleLabel = turn.role === "model" ? "ĐẠI SƯ AI" : "NGƯỜI DÙNG";
    const textParts: string[] = [];
    for (const part of turn.parts || []) {
      if (part.inlineData?.data) {
        blocks.push({
          type: "image",
          mime_type: part.inlineData.mimeType || "image/jpeg",
          data: part.inlineData.data,
        });
      }
      if (part.text) {
        textParts.push(part.text);
      }
    }
    const joined = textParts.join("\n").trim();
    if (joined) {
      if (idx === lastIdx && turn.role === "user") {
        transcriptLines.push(`\n[YÊU CẦU HIỆN TẠI CỦA NGƯỜI DÙNG]:\n${joined}`);
      } else {
        transcriptLines.push(`[${roleLabel}]:\n${joined}`);
      }
    }
  });

  const combinedText = transcriptLines.join("\n\n---\n\n");
  if (blocks.length === 0) {
    return combinedText;
  }
  blocks.push({ type: "text", text: combinedText });
  return blocks;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "20mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/ai/stream", async (req, res) => {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");

    try {
      const { contents, systemInstruction, model } = req.body || {};
      const ai = getGenAIClient();
      const targetModel =
        typeof model === "string" && model.trim() ? model.trim() : "gemini-4-hydrogen";
      const input = buildInteractionInput(contents);

      const stream = await ai.interactions.create({
        model: targetModel,
        input: input as any,
        system_instruction:
          typeof systemInstruction === "string" && systemInstruction.trim()
            ? systemInstruction
            : undefined,
        stream: true,
        store: false,
      });

      for await (const event of stream as any) {
        if (
          event?.event_type === "step.delta" &&
          event?.delta?.type === "text" &&
          event?.delta?.text
        ) {
          res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
        }
      }

      res.write(`data: [DONE]\n\n`);
      res.end();
    } catch (error: any) {
      console.error("Server /api/ai/stream error:", error);
      const message = error?.message || String(error) || "Unknown Gemini API error";
      const status = error?.status || error?.code || 500;
      res.write(`data: ${JSON.stringify({ error: message, status })}\n\n`);
      res.end();
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
