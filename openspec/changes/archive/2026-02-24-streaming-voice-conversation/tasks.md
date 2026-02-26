# Tasks: Streaming Voice Conversation (Gemini Live API)

## 1. Backend: WebSocket proxy and Gemini Live

- [x] 1.1 Add WebSocket server (e.g. `ws` package) that accepts client connections (separate port or same Node server)
- [x] 1.2 For each client connection, open a WebSocket to Gemini Live API (`BidiGenerateContent`) with API key
- [x] 1.3 Send `BidiGenerateContentSetup` with model, systemInstruction, and tools (Calendar, MCP, get_current_time) in Live API format
- [x] 1.4 Forward client audio (PCM 16 kHz) to Gemini as `BidiGenerateContentRealtimeInput`
- [x] 1.5 Forward Gemini server messages to client (audio chunks, text, tool calls); on tool call, execute tool and send `BidiGenerateContentToolResponse`
- [x] 1.6 Handle disconnect and cleanup (close Gemini WebSocket when client disconnects)

## 2. Client: Live voice UI and audio

- [x] 2.1 In Voice mode, connect to backend WebSocket (configurable URL, e.g. `NEXT_PUBLIC_VOICE_WS_URL` or same-origin upgrade)
- [x] 2.2 Capture microphone and encode to 16-bit PCM 16 kHz (or send raw and let server document expected format)
- [x] 2.3 Send audio chunks over WebSocket; optionally use client-side VAD to send only when user is speaking
- [x] 2.4 Receive audio from server (24 kHz PCM) and play via AudioContext / MediaSource or chunked playback
- [x] 2.5 Show UI state: connecting, listening, speaking, thinking (or error)
- [ ] 2.6 On “user started speaking” (or when receiving user turn), stop TTS playback if playing (mute-on-user-speech)

## 3. Tool and config wiring

- [x] 3.1 Convert existing tools (lib/tools.ts, MCP) to Gemini Live API tool declaration format and pass in setup
- [x] 3.2 Ensure system prompt used in Live setup matches chat (helpful assistant, tools, Calendar/MCP)
- [x] 3.3 Document env: `GEMINI_API_KEY`, optional `VOICE_WS_URL` (or proxy path), and any Live-specific config

## 4. Migration and docs

- [x] 4.1 Wire Voice tab to new live flow when available; keep or remove old one-shot `/api/voice` path
- [x] 4.2 Update README and .env.example with Live voice setup and WebSocket URL
