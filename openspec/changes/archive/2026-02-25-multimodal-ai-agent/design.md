# Design: Multimodal AI Agent

## Context

This is a new application (no existing codebase). The proposal defines a single AI assistant that accepts text, images, and real-time speech, uses Google Calendar and optionally MCP tools, and is built with Next.js, an AI agent library, Google Gemini, and Tailwind. Constraints: keep orchestration and tool calls server-side and separate from UI; support modality choice (text, images, real-time voice) and first-class Calendar + optional MCP.

## Goals / Non-Goals

**Goals:**

- Deliver the five capabilities from the proposal: multimodal interface, real-time voice, agent orchestration, Google Calendar integration, optional MCP tooling.
- Single Gemini-based agent that handles all modalities and tool use behind one API surface.
- User chooses input mode (text, image, or real-time speech) per session or per turn where applicable.
- Clear separation: UI sends user input and displays responses; server runs Gemini, tools, and (optionally) MCP.

**Non-Goals:**

- Other Google Workspace apps (Gmail, Drive, etc.) unless added later via MCP or separate capability.
- Offline or fully local inference; this design assumes cloud Gemini and optional cloud MCP.
- Multi-tenant or advanced auth (beyond single-user OAuth for Calendar and env-based API keys).
- Custom voice models or STT/TTS beyond what Gemini or chosen speech stack provides.

## Decisions

| Decision | Choice | Rationale / Alternatives |
|----------|--------|---------------------------|
| **Framework** | Next.js App Router | Fits API routes for agent and streaming; RSC can be used for static shell. Alternative: separate Express/Fastify backend — rejected to keep one repo and simpler deploy. |
| **AI agent / SDK** | Vercel AI SDK (e.g. `ai` + `@ai-sdk/google`) | Strong Gemini support, streaming, and tool/function-calling patterns; good fit for Next.js. Alternative: LangChain.js — more flexibility but heavier; prefer lighter, framework-aligned SDK for this app. |
| **Orchestration model** | Google Gemini (e.g. `gemini-1.5-pro` or `gemini-2.0`) | Multimodal (text, image, audio) and native tool/function calling; single model for reasoning and tool use. Model choice can be configurable (env). |
| **Real-time voice** | WebSocket for full-duplex voice | Enables low-latency send (audio up) and receive (audio/transcript down). Alternative: SSE + HTTP for upload — simpler but less natural for true back-and-forth voice; WebSocket chosen for “real-time conversation” requirement. |
| **Voice pipeline** | Browser capture → WebSocket → server; server streams Gemini response (audio or text) back over same WebSocket | Keeps processing server-side; client only captures and plays. STT can be Gemini Live or a dedicated STT; TTS can be Gemini or a separate TTS; exact providers left to implementation. |
| **Google Calendar** | Google Calendar API (REST) with OAuth2 | Standard way to create/list/update/delete events; agent receives tool definitions and invokes these from the server. OAuth tokens stored server-side (e.g. session or DB) per user. |
| **Tool layer** | Server-side tool registry: Calendar tools + optional MCP tools | Calendar tools implemented as first-class functions; MCP tools (if enabled) exposed via an MCP client that the agent can call. Same orchestration layer decides which tool to use. |
| **MCP** | Optional; MCP client in the app connecting to external MCP server(s) | Extensibility without hard-coding every integration. If “MCP server” means this app *exposes* tools via MCP, that can be a separate route/server; this design assumes the app is primarily an MCP *client* consuming tools. |
| **Secrets & config** | Env vars for Gemini API key and OAuth client; no keys in client | Keeps keys and tokens server-side; UI only gets session or opaque identifiers. |

## Risks / Trade-offs

| Risk / Trade-off | Mitigation |
|------------------|------------|
| **Gemini API key or OAuth credentials exposed** | Use server-only env; all Gemini and Calendar calls from API routes or server components; never send keys to the client. |
| **OAuth and token storage complexity** | Implement a single, well-documented OAuth flow (e.g. NextAuth or custom with secure cookie/session); document refresh and revocation. |
| **WebSocket state and scaling** | Run WebSocket on a single instance or use a store (e.g. Redis) if scaling horizontally; accept stateful server for MVP. |
| **Real-time voice latency** | Choose low-latency STT/TTS (or Gemini Live if used); tune chunk sizes and streaming; set user expectations for “near real-time.” |
| **MCP optional** | Ship without MCP first; add MCP client and tool discovery when needed; avoid blocking Calendar and core agent on MCP. |

## Migration Plan

- **Initial deploy**: New app; no migration from existing system. Deploy Next.js app (e.g. Vercel or Node host) with env for Gemini and Google OAuth; enable WebSocket if required by host (e.g. Vercel supports streaming; dedicated WebSocket may need a separate process or provider).
- **Rollback**: Standard: revert to previous deployment; no shared DB or external state that requires migration back.

## Open Questions

- **Exact Gemini model**: Pin to `gemini-1.5-pro` vs `gemini-2.0` (or other) for cost vs capability; make configurable via env.
- **MCP as server**: If the app must *be* an MCP server (expose tools to other clients), define a separate small MCP server or route and how the main agent reuses those tools.
- **Multi–Calendar account**: Whether to support multiple Google accounts or calendars per user; impacts OAuth and tool schema.
