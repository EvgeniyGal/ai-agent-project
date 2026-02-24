import { NextRequest, NextResponse } from "next/server";
import { getTokensFromCode, encodeTokensForCookie, CALENDAR_COOKIE_OPTIONS } from "@/lib/google-oauth";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  if (!code) {
    return NextResponse.redirect(baseUrl + "?calendar_auth=missing_code");
  }
  try {
    const raw = await getTokensFromCode(code);
    const tokens = {
      access_token: raw.access_token ?? undefined,
      refresh_token: raw.refresh_token ?? undefined,
    };
    const cookieValue = encodeTokensForCookie(tokens);
    const res = NextResponse.redirect(baseUrl + "?calendar_auth=ok");
    res.cookies.set("calendar_tokens", cookieValue, CALENDAR_COOKIE_OPTIONS);
    return res;
  } catch (e) {
    console.error("Google callback error:", e);
    return NextResponse.redirect(baseUrl + "?calendar_auth=error");
  }
}
