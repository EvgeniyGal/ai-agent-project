# AI Agent

Multimodal AI assistant: text, images, and real-time speech. Built with Next.js, Vercel AI SDK, and Google Gemini. Supports Google Calendar and optional MCP tools.

## Tech stack

- **Next.js** (App Router) + **TypeScript**
- **Tailwind CSS** for UI
- **Vercel AI SDK** (`ai`, `@ai-sdk/google`) + **Google Gemini** for the agent
- **WebSocket** (or equivalent) for real-time voice

## Environment variables

Copy `.env.example` to `.env.local` and set:

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | Yes | Google Gemini API key. Create one at [Google AI Studio](https://aistudio.google.com/apikey). |
| `GEMINI_MODEL` | No | Model id (default: `gemini-2.0-flash`). Example: `gemini-1.5-pro`. |

For Google Calendar integration (optional):

| Variable | Required | Description |
|----------|----------|-------------|
| `GOOGLE_CLIENT_ID` | For Calendar | OAuth2 client ID from Google Cloud Console. |
| `GOOGLE_CLIENT_SECRET` | For Calendar | OAuth2 client secret. |
| `GOOGLE_REDIRECT_URI` | For Calendar | OAuth2 redirect URI (e.g. `http://localhost:3000/api/auth/google/callback`). |
| `NEXT_PUBLIC_APP_URL` | For Calendar | App base URL (e.g. `http://localhost:3000`) for redirects. |

For MCP (optional):

| Variable | Required | Description |
|----------|----------|-------------|
| `MCP_SERVER_URL` | For MCP | URL of the MCP server to connect to. Omit to disable MCP. |

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — Start dev server (Turbopack)
- `npm run build` — Production build
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
