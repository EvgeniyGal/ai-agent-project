import { google } from "googleapis";
import { cookies } from "next/headers";

const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar";
const COOKIE_NAME = "calendar_tokens";

export function getOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error("GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI must be set");
  }
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function getAuthUrl(): string {
  const oauth2 = getOAuth2Client();
  return oauth2.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [CALENDAR_SCOPE],
  });
}

export async function getTokensFromCode(code: string) {
  const oauth2 = getOAuth2Client();
  const { tokens } = await oauth2.getToken(code);
  return tokens;
}

export async function getStoredTokens(): Promise<{ access_token?: string; refresh_token?: string } | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as {
      access_token?: string;
      refresh_token?: string;
    };
  } catch {
    return null;
  }
}

export function encodeTokensForCookie(tokens: { access_token?: string; refresh_token?: string }): string {
  return Buffer.from(JSON.stringify(tokens), "utf8").toString("base64url");
}

export const CALENDAR_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24 * 30,
  path: "/",
};

export async function getCalendarClient() {
  const tokens = await getStoredTokens();
  if (!tokens?.refresh_token && !tokens?.access_token) return null;
  const oauth2 = getOAuth2Client();
  oauth2.setCredentials(tokens);
  const calendar = google.calendar({ version: "v3", auth: oauth2 });
  return calendar;
}
