# AGENTS.md

## Cursor Cloud specific instructions

### Services

| Service | Command | Port | Notes |
|---------|---------|------|-------|
| Next.js dev server | `npm run dev` | 3000 | Main app. See `README.md` for all scripts. |
| Voice WebSocket server | `npm run voice:server` | 3001 | Optional; only for real-time voice feature. |

### Environment

- Requires `GEMINI_API_KEY` in `.env.local`. Create from `.env.example`.
- No databases, Docker, or external services needed to run the core app.
- The `.eslintrc.json` uses `next/core-web-vitals` (base config). The repo ships without an ESLint config; `next lint` will prompt interactively without one.

### Known issues

- `npm run build` fails due to a pre-existing TypeScript type error in `components/VoicePanelLive.tsx` and `app/chat/page.tsx`. The dev server (`npm run dev --turbopack`) works fine regardless.
- `npm run lint` reports 0 errors with the base config but would report 3 errors (`prefer-const`, unused vars) with the strict `next/typescript` config.
