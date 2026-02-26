# Proposal: Multimodal AI Agent

## Why

Users need a single assistant that accepts text, images, and real-time speech and can take action (e.g. manage calendar) instead of switching between chat, voice, and separate tools. Building this now is practical: Gemini supports multimodal and tool use, and the chosen stack (Next.js, agent libraries, WebSocket) makes one coherent app feasible.

## What Changes

- **Multimodal input**: Users can choose per interaction among **text input**, **image input** (upload or paste), and **real-time speech** (live conversation over WebSocket or equivalent).
- **AI agent**: A single agent powered by Google Gemini that understands text, images, and speech, uses tools, and behaves as a helpful assistant (answers, follows up, confirms results).
- **Google Calendar as first-class tooling**: The agent can create, list, update, and delete calendar events and perform other Google Calendar operations on the user’s behalf.
- **Optional MCP**: An MCP (Model Context Protocol) server for extensible tools alongside or instead of built-in integrations.
- **Stack**: Next.js app, an AI-agent library (e.g. Vercel AI SDK or similar), Google Gemini API for orchestration, Tailwind for UI, and real-time tech (e.g. WebSocket/streaming) for voice.

## Capabilities

### New Capabilities

- `multimodal-interface`: User-facing interface with modality choice (text, images, real-time speech), input handling for each type, and Tailwind-based UI.
- `real-time-voice`: Real-time speech conversation (capture, streaming, and playback) over WebSocket or equivalent.
- `agent-orchestration`: Gemini-based agent with multimodal understanding, tool selection and execution, and helpful assistant behavior (including follow-up and result confirmation).
- `google-calendar-integration`: Google Calendar as a first-class tool: create, list, update, delete events, and other Calendar operations the API supports.
- `mcp-tooling`: Optional MCP server integration so the agent can use MCP-exposed tools in addition to built-in ones.

### Modified Capabilities

- *(None — no existing specs in this repo.)*

## Impact

- **Codebase**: New Next.js app (or new area in existing app) with API routes for the agent, streaming/WebSocket for voice, and UI components for chat and modality selection.
- **APIs**: Google Gemini API (and optionally Google Calendar / OAuth), plus any MCP server endpoints.
- **Dependencies**: Next.js, AI agent library, Gemini client, Tailwind, WebSocket or streaming library, and optionally Google APIs and MCP client/server packages.
- **Systems**: Reliance on Google Gemini and, if used, Google Cloud/Calendar and any MCP servers; real-time infrastructure for voice (e.g. WebSocket server or managed service).
