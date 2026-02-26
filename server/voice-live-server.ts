/**
 * WebSocket server that proxies client connections to Gemini Live API (BidiGenerateContent).
 * Run with: npm run voice:server (loads .env automatically).
 * Set GEMINI_API_KEY in .env and optionally VOICE_WS_PORT (default 3001).
 * Note: @google/genai may log "non-text parts inlineData..." per chunk; that is SDK noise and can be ignored.
 */
import "dotenv/config";
import { WebSocketServer } from "ws";
import { GoogleGenAI, Modality, type FunctionDeclaration } from "@google/genai/node";
import {
  getLiveToolDeclarations,
  LIVE_SYSTEM_PROMPT,
  executeLiveTool,
} from "../lib/gemini-live-tools";

const PORT = parseInt(process.env.VOICE_WS_PORT ?? "3001", 10);
const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.error("GEMINI_API_KEY is required. Set it in .env or environment.");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });
const wss = new WebSocketServer({ port: PORT });

const LIVE_MODEL =
  process.env.GEMINI_LIVE_MODEL ??
  process.env.GEMINI_MODEL ??
  "gemini-2.0-flash-live-preview-04-09";

console.log(`Voice Live WebSocket server listening on ws://localhost:${PORT}`);
console.log(`Using Live model: ${LIVE_MODEL}`);
console.log("Connect from the client with Voice tab → Live mode.");

wss.on("connection", (clientWs) => {
  let session: Awaited<ReturnType<typeof ai.live.connect>> | null = null;
  let calendarTokens: { access_token?: string; refresh_token?: string } | null = null;
  console.log("[voice] Client connected");

  const connectToGemini = async () => {
    const tools = getLiveToolDeclarations();
    session = await ai.live.connect({
      model: LIVE_MODEL,
      config: {
        responseModalities: [Modality.AUDIO],
        systemInstruction: {
          parts: [{ text: LIVE_SYSTEM_PROMPT }],
        },
        tools: [{ functionDeclarations: tools as FunctionDeclaration[] }],
      },
      callbacks: {
        onopen: () => {
          console.log("[voice] Gemini Live session ready");
          try {
            clientWs.send(JSON.stringify({ type: "connected" }));
          } catch {}
        },
        onmessage: (e: {
          serverContent?: { modelTurn?: { parts?: Array<{ inlineData?: { data?: string }; text?: string }> }; turnComplete?: boolean };
          toolCall?: { functionCalls?: Array<{ id?: string; name?: string; args?: Record<string, unknown> }> };
        } & { data?: string; text?: string }) => {
          try {
            const msg = e as {
              serverContent?: { modelTurn?: { parts?: Array<{ inlineData?: { data?: string }; text?: string }> }; turnComplete?: boolean };
              toolCall?: { functionCalls?: Array<{ id?: string; name?: string; args?: Record<string, unknown> }> };
              data?: string;
              text?: string;
            };
            if (msg.toolCall?.functionCalls?.length) {
              const functionCalls = msg.toolCall.functionCalls;
              Promise.all(
                functionCalls.map(async (fc) => {
                  const result = await executeLiveTool(fc.name ?? "", fc.args ?? {}, { calendarTokens });
                  session?.sendToolResponse({
                    functionResponses: [
                      { id: fc.id, name: fc.name, response: result },
                    ],
                  });
                })
              ).catch((err) => console.error("Tool execution error:", err));
              return;
            }
            let sentAudio = false;
            if (msg.serverContent?.modelTurn?.parts) {
              for (const part of msg.serverContent.modelTurn.parts) {
                if (part.inlineData?.data) {
                  clientWs.send(JSON.stringify({ type: "audio", data: part.inlineData.data }));
                  sentAudio = true;
                }
                if (part.text) {
                  clientWs.send(JSON.stringify({ type: "text", text: part.text }));
                }
              }
            }
            if (msg.serverContent?.turnComplete) {
              clientWs.send(JSON.stringify({ type: "turnComplete" }));
            }
            if (!sentAudio && msg.data) clientWs.send(JSON.stringify({ type: "audio", data: msg.data }));
            if (msg.text) clientWs.send(JSON.stringify({ type: "text", text: msg.text }));
          } catch (err) {
            console.error("Forward error:", err);
          }
        },
        onerror: (err: unknown) => {
          console.error("[voice] Gemini Live error:", err);
          try {
            clientWs.send(
              JSON.stringify({
                type: "error",
                message: err instanceof Error ? err.message : "Unknown error",
              })
            );
          } catch {}
        },
        onclose: () => {
          try {
            clientWs.send(JSON.stringify({ type: "closed" }));
          } catch {}
        },
      },
    });
  };

  connectToGemini().catch((err) => {
    console.error("[voice] Failed to connect to Gemini Live:", err);
    try {
      clientWs.send(
        JSON.stringify({
          type: "error",
          message: err instanceof Error ? err.message : "Connection failed",
        })
      );
      clientWs.close();
    } catch {}
  });

  clientWs.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === "calendar_tokens" && msg.tokens) {
        calendarTokens = msg.tokens;
        console.log("[voice] Calendar tokens received, calendar tools enabled");
        return;
      }
      if (!session) return;
      if (msg.type === "audio" && msg.data) {
        session.sendRealtimeInput({
          audio: {
            data: msg.data,
            mimeType: "audio/pcm;rate=16000",
          },
        });
      }
      if (msg.type === "end") {
        session.sendRealtimeInput({ audioStreamEnd: true });
      }
    } catch (err) {
      console.error("Client message error:", err);
    }
  });

  clientWs.on("close", () => {
    session?.close();
    session = null;
  });
});
