# Design: Streaming Voice Conversation

## Context

The app today has a one-shot voice path: the user records in `VoicePanel`, uploads audio to `POST /api/voice`, and receives a text transcript from Gemini. There is no TTS and no turn-taking. This design adds a **streaming voice conversation** mode: one continuous session where the user speaks, the AI replies by voice (streaming TTS), and when the user starts speaking again the AI mutes and the app listens, then the AI responds again—like a phone call.

Constraints: keep using the existing agent stack (Vercel AI SDK, Gemini, tools for Calendar and MCP). Text and image modalities stay as-is. Prefer TypeScript and clear separation between orchestration and UI.

## Goals / Non-Goals

**Goals:**

- Single continuous voice session with turn-taking: user speaks → AI responds by voice → user speaks again → repeat.
- Streaming where possible: STT and TTS streamed so latency feels low.
- Mute-on-user-speech: when the user starts talking, AI playback stops and the app captures the next utterance.
- Reuse existing agent: same model, system prompt, and tools (Calendar, MCP) for voice turns; voice input/output are another transport.
- Clear UI state: listening vs speaking vs thinking.

**Non-Goals:**

- Changing text or image flows, or the existing chat API.
- Supporting multiple simultaneous voice sessions per user.
- Offline or P2P voice; server-mediated only.
- Custom wake word or hotword; user explicitly enters “voice mode” and speaks.

## Decisions

### 1. Real-time transport: Gemini Live API (BidiGenerateContent) over WebSocket

Use **Google’s Gemini Live API** for bidirectional streaming. The client connects to our backend WebSocket; the backend maintains a **single WebSocket to Gemini** (`wss://generativelanguage.googleapis.com/ws/.../BidiGenerateContent`) per voice session. Gemini Live provides native streaming STT + model + TTS in one pipe: we send real-time audio (and optional text), receive audio and/or text back, and can register tools (Calendar, MCP) and respond with `BidiGenerateContentToolResponse`. This is the same conceptual model as “our” WebSocket but uses Gemini’s built-in live pipeline instead of separate STT/TTS services.

**Alternatives:** Custom WebSocket + separate STT + agent + TTS—more moving parts and latency. **Choice:** Gemini Live API for a single, real-time voice pipeline with session memory and tool support.

### 2. Where STT runs: inside Gemini Live API

**STT is handled inside the Live API.** We send raw audio via `BidiGenerateContentRealtimeInput`; Gemini transcribes and runs the model in one flow. No separate STT service. Our backend forwards client audio to Gemini and forwards Gemini’s responses (audio/text, tool calls) back to the client.

### 3. Where TTS runs: inside Gemini Live API

**TTS is handled inside the Live API.** We configure the session for audio output (e.g. `responseModalities: ["AUDIO"]`). Gemini streams spoken replies as 24 kHz 16-bit PCM. Our backend forwards these chunks to the client for playback. No separate TTS service.

### 4. “User started speaking” (mute AI): client-side VAD

Use **client-side voice activity detection (VAD)** so the client can send a “user started speaking” signal (or start streaming user audio) and stop playing TTS immediately, without waiting for a full utterance. Reduces latency and avoids sending silence to the server.

**Alternatives:** Server-side VAD on uploaded chunks—doable but adds round-trip delay. **Choice:** Client-side VAD (e.g. simple energy threshold or a small library) to keep mute-on-user-speech responsive.

### 5. Session and conversation context

One **backend WebSocket to Gemini** = one voice session. Gemini Live maintains session memory; we send `BidiGenerateContentSetup` once (model, systemInstruction, tools) and then stream `BidiGenerateContentRealtimeInput` (audio). Session is created when the client connects to our WebSocket and we open the Gemini Live connection; it ends when the client or we disconnect. Session limits (e.g. ~15 min audio-only) apply per Gemini’s docs.

**Reconnection:** If the WebSocket drops, start a new session (new Gemini connection); optional session resumption later if we adopt Gemini’s session APIs.

### 6. Integration with existing agent (tools)

We reuse the **same tool set** (Calendar, MCP, get_current_time) by declaring them in `BidiGenerateContentSetup.tools` in the format the Live API expects. When Gemini sends a tool call, our backend runs the tool and sends `BidiGenerateContentToolResponse`. Same system prompt and behavior as chat; voice is another transport to the same “agent.”

## Gemini Live API (reference)

- **Endpoint:** `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent` (API key via query, e.g. `?key=...`).
- **Message types (client → Gemini):** `setup` (model, systemInstruction, tools, generationConfig), `realtimeInput` (audio/text), `toolResponse` (after tool calls).
- **Message types (Gemini → client):** `serverContent` (e.g. audio, text), `toolCall` (when model requests a tool).
- **Audio:** Input 16 kHz, 16-bit PCM; output 24 kHz, 16-bit PCM. Session limits: ~15 min audio-only (see Google docs).

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Gemini (or chosen provider) has no streaming STT/TTS or strict limits | Use a dedicated STT/TTS provider and keep Gemini for text reasoning; or adopt Gemini Live / Multimodal when available and document limits. |
| WebSocket adds ops and scaling complexity vs REST | Run WebSocket on same Next.js server or a small WebSocket server; document max concurrent sessions and timeouts. |
| Client VAD false positives (e.g. background noise) cause unwanted mute | Tune VAD threshold; optional “push to talk” fallback or “mute AI” button. |
| TTS latency feels high | Stream TTS as soon as first tokens are available; consider streaming model output and TTS in parallel (e.g. sentence-by-sentence). |
| Tool calls during voice: user hears nothing while tool runs | Send a short “thinking” or “one moment” TTS, then speak the tool result and final reply. |

## Migration Plan

1. **Add** the new WebSocket endpoint and streaming-voice UI path alongside the current voice feature.
2. **Implement** streaming STT → agent → streaming TTS and client VAD + mute-on-user-speech in the new path.
3. **Wire** voice mode in the UI to the new flow (e.g. “Voice” tab opens the streaming session).
4. **Deprecate** the old one-shot flow: remove or hide the previous “record → send → transcript” path once the new flow is stable; optionally keep a simple “transcript only” mode if useful.
5. **Rollback:** Feature-flag or route the “Voice” tab back to the old one-shot flow if issues arise; no data migration.

## Open Questions (resolved for Gemini Live API)

- **Gemini Live:** We use the Live API; STT and TTS are native. No separate STT/TTS provider.
- **Audio format:** Live API uses **16-bit little-endian PCM**. Input natively 16 kHz (Gemini can resample); output 24 kHz. Client sends PCM 16 kHz; client plays back 24 kHz PCM from Gemini.
- **Session persistence:** Sessions are ephemeral per WebSocket; no DB persistence for v1. Optional: use Gemini’s session resumption later.
