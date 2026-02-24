import { NextResponse } from "next/server";
import { getAuthUrl } from "@/lib/google-oauth";

export async function GET() {
  try {
    const url = getAuthUrl();
    return NextResponse.redirect(url);
  } catch (e) {
    console.error("Google auth error:", e);
    return NextResponse.redirect(new URL("/", process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"));
  }
}
