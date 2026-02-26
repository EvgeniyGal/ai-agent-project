# Proposal: Streaming Voice Conversation

## Why

The current voice feature is push-to-talk and one-shot: the user records, sends, and gets a single text (or transcript) response. Users want a **continuous, turn-taking voice conversation**—like talking on a call—where they speak, the AI replies by voice (streaming), and when the user starts talking again the AI mutes and listens, then responds again. This matches expectations set by assistants like OpenAI’s voice mode and makes voice a first-class, natural input modality alongside text and images.

## What Changes

- Replace the current one-shot voice flow (record → send → read transcript) with a **streaming voice conversation** mode.
- **Real-time turn-taking**: User speaks → AI responds by voice (streaming TTS). When the user begins speaking again, the AI output mutes, the app listens to the user, then the AI responds again. No explicit “push to talk” or “send” for each turn.
- **Streaming throughout**: Speech-to-text (STT) and text-to-speech (TTS) use streaming where supported (e.g. Gemini or provider APIs) so the conversation feels live.
- **In-scope modality**: Real-time speech only for this change. Text and image modalities remain unchanged; Calendar and MCP tooling remain first-class and usable during voice turns.
- **UI**: Voice mode shows an active conversation (e.g. waveform or “listening” / “speaking” state), with clear indication when the app is listening vs when the AI is speaking.

## Capabilities

### New Capabilities

- **streaming-voice-conversation**: Turn-taking voice conversation with streaming STT and TTS, mute-on-user-speech behavior, and a single continuous session (WebSocket or equivalent) for the voice modality. Covers session lifecycle, VAD or equivalent for “user started speaking” detection, and integration with the existing agent (Gemini, tools).

### Modified Capabilities

- None. Main specs in `openspec/specs/` are empty; this change introduces the new capability above. The existing voice UI and `/api/voice` route will be replaced or refactored as part of implementation, but no existing *spec-level* capability is being modified.

## Impact

- **Code**: `app/api/voice/route.ts`, `components/VoicePanel.tsx`, and any one-shot voice wiring will be refactored or replaced. New or updated real-time transport (e.g. WebSocket or streaming HTTP) for voice.
- **APIs**: Dependence on Gemini (or other provider) for streaming STT and TTS; possible new WebSocket or streaming endpoint for the voice session.
- **Dependencies**: May add or change packages for WebSocket server, streaming TTS/STT, or VAD.
- **Systems**: Agent orchestration and tool use (Calendar, MCP) must work within the same conversation context during voice turns; no change to tool contracts, but invocation path may be extended for voice-driven tool calls.
