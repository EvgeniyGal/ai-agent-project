# Spec: Real-Time Voice

## ADDED Requirements

### Requirement: Full-duplex voice channel

The system SHALL provide a real-time, full-duplex channel for voice conversation. The client SHALL capture audio from the user and send it to the server over this channel. The server SHALL be able to send back audio or transcript over the same channel. The implementation SHALL use WebSocket or an equivalent technology that supports bidirectional streaming.

#### Scenario: Voice session established

- **WHEN** the user starts a real-time voice session
- **THEN** the system SHALL open a connection (e.g. WebSocket) to the server and SHALL be ready to send and receive voice or transcript data

#### Scenario: User speech sent to server

- **WHEN** the user speaks while the voice session is active
- **THEN** the system SHALL stream the captured audio to the server over the real-time channel

#### Scenario: Agent response delivered

- **WHEN** the agent produces a voice or text response during a voice session
- **THEN** the system SHALL deliver the response to the user (as audio playback and/or transcript) over the same channel

### Requirement: Capture and playback

The client SHALL capture microphone input for the user’s speech and SHALL support playback of the agent’s audio response (when the server sends audio). The system SHALL handle connection errors and reconnection in a way that does not leave the user without feedback.

#### Scenario: Microphone capture

- **WHEN** the user has granted microphone access and is in voice mode
- **THEN** the system SHALL capture audio from the microphone and SHALL stream it to the server according to the real-time protocol

#### Scenario: Playback of agent audio

- **WHEN** the server sends audio in the agent response
- **THEN** the client SHALL play the audio to the user (or SHALL display transcript if the response is text-only)
