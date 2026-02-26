# Spec: Streaming Voice Conversation

## ADDED Requirements

### Requirement: Voice session over WebSocket

The system SHALL provide a single WebSocket endpoint for the voice modality. One WebSocket connection SHALL represent one continuous voice session. The client SHALL send audio chunks and control messages over the same connection; the server SHALL send TTS audio, transcripts, and session state over the same connection.

#### Scenario: User enters voice mode and connects

- **WHEN** the user selects the voice modality and the client establishes a WebSocket connection to the voice endpoint
- **THEN** the server accepts the connection and creates a new conversation session for that connection

#### Scenario: Session ends on disconnect

- **WHEN** the WebSocket connection closes (client or server)
- **THEN** the server SHALL treat the voice session as ended and SHALL not retain session state for that connection unless reconnection is explicitly supported

---

### Requirement: Server-side streaming speech-to-text

The system SHALL perform speech-to-text (STT) on the server. The server SHALL accept streaming audio from the client and SHALL produce a transcript (streamed or final) that is fed into the same agent (model, tools, system prompt) used for text and image inputs.

#### Scenario: User speaks and transcript is used by agent

- **WHEN** the client sends streaming audio and the server has sufficient audio to produce a transcript (interim or final)
- **THEN** the server SHALL add the transcript as a user message to the conversation and SHALL invoke the agent with the full conversation history

#### Scenario: Tool use during voice turn

- **WHEN** the agent decides to call a tool (e.g. Calendar, MCP) during a voice turn
- **THEN** the server SHALL execute the tool and SHALL continue the agent loop until a final assistant text reply is produced for TTS

---

### Requirement: Server-side streaming text-to-speech

The system SHALL produce assistant replies as audio using server-side text-to-speech (TTS) and SHALL stream TTS audio to the client over the WebSocket. The client SHALL be able to play the stream as it arrives.

#### Scenario: Assistant reply is streamed as audio

- **WHEN** the agent produces a text reply (after any tool calls) for a voice turn
- **THEN** the server SHALL convert the reply to audio via TTS and SHALL stream the audio to the client over the WebSocket

#### Scenario: TTS can start from partial content

- **WHEN** the implementation supports streaming TTS from partial text (e.g. sentence-by-sentence)
- **THEN** the server MAY stream TTS audio as soon as a playable segment is available to reduce perceived latency

---

### Requirement: Mute-on-user-speech

The system SHALL stop playing TTS and SHALL start capturing user audio when the user begins speaking while the assistant is speaking. The client SHALL use voice activity detection (VAD) or an equivalent mechanism to detect that the user has started speaking and SHALL signal the server and/or stop playback and start sending user audio.

#### Scenario: User interrupts assistant

- **WHEN** the client detects that the user has started speaking (e.g. via client-side VAD) while TTS is playing
- **THEN** the client SHALL stop TTS playback and SHALL send a signal and/or streaming user audio so the server can treat the current assistant turn as interrupted and process the new user utterance

#### Scenario: Server receives user speech during TTS

- **WHEN** the server receives a "user started speaking" signal or new user audio while it is sending TTS for the current turn
- **THEN** the server SHALL cease sending further TTS for that turn and SHALL process the new user input as the next turn

---

### Requirement: Turn-taking conversation context

The system SHALL maintain a single conversation buffer (message list) per voice session. Each user utterance (from STT) and each assistant reply (before TTS) SHALL be appended to that buffer. The same agent logic (model, system prompt, tools) SHALL be used for each turn.

#### Scenario: Multi-turn voice conversation

- **WHEN** the user and assistant complete multiple voice turns in the same session
- **THEN** each user transcript and each assistant reply SHALL be stored in the session conversation history and SHALL be available to the agent for subsequent turns

#### Scenario: Calendar and MCP tools available in voice

- **WHEN** the user asks a question during a voice turn that requires a tool (e.g. "What's on my calendar today?")
- **THEN** the server SHALL invoke the same tool registry (Calendar, MCP) as in the text chat and SHALL return the assistant's reply (including tool results) via TTS

---

### Requirement: Voice UI state

The voice-mode UI SHALL display clear states to the user: listening (capturing user speech), speaking (playing assistant TTS), and thinking (agent or tools running, no TTS yet). The UI SHALL allow the user to leave voice mode and close the session.

#### Scenario: User sees listening state

- **WHEN** the session is active and the system is waiting for or capturing user speech
- **THEN** the UI SHALL show an indication that the app is listening (e.g. "Listening", waveform, or equivalent)

#### Scenario: User sees speaking state

- **WHEN** the assistant reply is being played as TTS
- **THEN** the UI SHALL show an indication that the assistant is speaking (e.g. "Speaking", waveform, or equivalent)

#### Scenario: User ends voice session

- **WHEN** the user leaves voice mode or closes the voice session
- **THEN** the client SHALL close the WebSocket and the server SHALL end the session
