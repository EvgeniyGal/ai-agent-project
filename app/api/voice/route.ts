import { NextRequest } from "next/server";

export const maxDuration = 30;

const SYSTEM_PROMPT = `You are a helpful voice assistant. The user will send you audio. Transcribe what they said and respond concisely in text. If they ask a question, answer it. If they ask you to do something (e.g. calendar), say you can help and summarize what they want. Keep responses brief for voice.`;

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "GEMINI_API_KEY not configured" }, { status: 500 });
  }

  let body: { audio: string; mimeType?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { audio, mimeType = "audio/webm" } = body;
  if (!audio || typeof audio !== "string") {
    return Response.json({ error: "Missing audio (base64)" }, { status: 400 });
  }

  const modelId = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${apiKey}`;

  const payload = {
    contents: [
      {
        role: "user",
        parts: [
          { text: SYSTEM_PROMPT + "\n\n[User audio below — transcribe and respond.]" },
          { inlineData: { mimeType, data: audio } },
        ],
      },
    ],
    generationConfig: {
      maxOutputTokens: 1024,
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("Gemini voice error:", res.status, err);
    return Response.json(
      { error: "Voice processing failed", details: err.slice(0, 200) },
      { status: 502 }
    );
  }

  interface GeminiResponse {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  }
  const data = (await res.json()) as GeminiResponse;
  const text =
    data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ??
    "I couldn't process that audio. Please try again.";

  return Response.json({ text });
}
