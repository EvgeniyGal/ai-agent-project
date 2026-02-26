import { NextResponse } from "next/server";
import { getStoredTokens } from "@/lib/google-oauth";

/**
 * Returns the current user's Google Calendar OAuth tokens if they are stored (same-origin only).
 * Used by the Live voice client to send tokens to the voice WebSocket server so it can run Calendar tools.
 */
export async function GET() {
  const tokens = await getStoredTokens();
  if (!tokens?.access_token && !tokens?.refresh_token) {
    return NextResponse.json({ tokens: null });
  }
  return NextResponse.json({
    tokens: {
      access_token: tokens.access_token ?? undefined,
      refresh_token: tokens.refresh_token ?? undefined,
    },
  });
}
