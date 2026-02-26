# Tasks: Multimodal AI Agent

## 1. Setup

- [x] 1.1 Create Next.js app with App Router and TypeScript
- [x] 1.2 Add Tailwind CSS and configure for the UI
- [x] 1.3 Add Vercel AI SDK (`ai`, `@ai-sdk/google`) and configure Gemini client with env-based API key
- [x] 1.4 Define env schema (e.g. `GEMINI_API_KEY`) and document in README

## 2. Agent orchestration

- [x] 2.1 Implement server-side API route that accepts text and streams Gemini response (no tools)
- [x] 2.2 Add tool/function-calling support in the route: define tool schema and execute tool calls in a loop until final response
- [x] 2.3 Add support for image input in the same route (multimodal request to Gemini)
- [x] 2.4 Implement system prompt and behavior for helpful assistant (follow-up, confirmation of results)

## 3. Google Calendar integration

- [x] 3.1 Set up Google OAuth2 (client ID/secret in env) and implement OAuth flow and callback route
- [x] 3.2 Store and refresh OAuth tokens server-side (e.g. session or DB)
- [x] 3.3 Implement Calendar tool: create event (title, start, end) via Google Calendar API
- [x] 3.4 Implement Calendar tool: list events with time range
- [x] 3.5 Implement Calendar tool: update event and delete event
- [x] 3.6 Register Calendar tools in the agent tool registry and handle “user not connected” when tokens missing

## 4. Multimodal interface

- [x] 4.1 Build chat layout with Tailwind: message list, input area, and send controls
- [x] 4.2 Add modality selector (text / image / real-time speech) per session or per turn
- [x] 4.3 Implement text input and submit; call agent API and display streamed response
- [x] 4.4 Implement image input (upload or paste); send image(s) and optional caption to agent API and display response
- [x] 4.5 Style all components with Tailwind for consistent look and accessibility

## 5. Real-time voice

- [x] 5.1 Add WebSocket (or equivalent) server endpoint for voice session
- [x] 5.2 Implement client: request microphone, capture audio, and stream to server over WebSocket
- [x] 5.3 Implement server: receive audio stream, call Gemini (or STT), return transcript or TTS audio over WebSocket
- [x] 5.4 Implement client: play back agent audio (or show transcript) when response is received
- [x] 5.5 Wire voice modality in UI to start/stop voice session and show status

## 6. MCP tooling (optional)

- [x] 6.1 Add MCP client dependency and configure connection to external MCP server(s) via env
- [x] 6.2 Discover MCP tools and register them in the agent tool registry when MCP is enabled
- [x] 6.3 Execute MCP tool calls on the server and pass results back to the agent
- [x] 6.4 Ensure app runs correctly when MCP is disabled (no MCP server configured)
