import type { calendar_v3 } from "googleapis";
import { getCalendarClient, getCalendarClientFromTokens } from "./google-oauth";

const PRIMARY = "primary";

type CalendarClient = Awaited<ReturnType<typeof getCalendarClient>>;

export async function createCalendarEvent(
  params: { title: string; start: string; end: string; description?: string },
  calendarOrTokens?: CalendarClient | { access_token?: string; refresh_token?: string } | null
) {
  const calendar =
    calendarOrTokens && "events" in calendarOrTokens
      ? calendarOrTokens
      : getCalendarClientFromTokens(calendarOrTokens as { access_token?: string; refresh_token?: string } | undefined) ?? (await getCalendarClient());
  if (!calendar) return { error: "Calendar not connected. Please connect Google Calendar in settings." };
  const res = await calendar.events.insert({
    calendarId: PRIMARY,
    requestBody: {
      summary: params.title,
      description: params.description,
      start: { dateTime: params.start, timeZone: "UTC" },
      end: { dateTime: params.end, timeZone: "UTC" },
    },
  });
  const event = res.data;
  return { id: event.id, summary: event.summary, start: event.start?.dateTime, end: event.end?.dateTime };
}

export async function listCalendarEvents(
  params: { timeMin?: string; timeMax?: string; maxResults?: number },
  calendarOrTokens?: CalendarClient | { access_token?: string; refresh_token?: string } | null
) {
  const calendar =
    calendarOrTokens && "events" in calendarOrTokens
      ? calendarOrTokens
      : getCalendarClientFromTokens(calendarOrTokens as { access_token?: string; refresh_token?: string } | undefined) ?? (await getCalendarClient());
  if (!calendar) return { error: "Calendar not connected. Please connect Google Calendar in settings." };
  const res = await calendar.events.list({
    calendarId: PRIMARY,
    timeMin: params.timeMin ?? new Date().toISOString(),
    timeMax: params.timeMax,
    maxResults: params.maxResults ?? 10,
    singleEvents: true,
    orderBy: "startTime",
  });
  const items = (res.data.items ?? []) as calendar_v3.Schema$Event[];
  return {
    events: items.map((e) => ({
      id: e.id,
      summary: e.summary,
      start: e.start?.dateTime ?? e.start?.date,
      end: e.end?.dateTime ?? e.end?.date,
    })),
  };
}

export async function updateCalendarEvent(
  eventId: string,
  params: { title?: string; start?: string; end?: string },
  calendarOrTokens?: CalendarClient | { access_token?: string; refresh_token?: string } | null
) {
  const calendar =
    calendarOrTokens && "events" in calendarOrTokens
      ? calendarOrTokens
      : getCalendarClientFromTokens(calendarOrTokens as { access_token?: string; refresh_token?: string } | undefined) ?? (await getCalendarClient());
  if (!calendar) return { error: "Calendar not connected. Please connect Google Calendar in settings." };
  const res = await calendar.events.patch({
    calendarId: PRIMARY,
    eventId,
    requestBody: {
      ...(params.title && { summary: params.title }),
      ...(params.start && { start: { dateTime: params.start, timeZone: "UTC" } }),
      ...(params.end && { end: { dateTime: params.end, timeZone: "UTC" } }),
    },
  });
  const event = res.data;
  return { id: event.id, summary: event.summary, start: event.start?.dateTime, end: event.end?.dateTime };
}

export async function deleteCalendarEvent(
  eventId: string,
  calendarOrTokens?: CalendarClient | { access_token?: string; refresh_token?: string } | null
) {
  const calendar =
    calendarOrTokens && "events" in calendarOrTokens
      ? calendarOrTokens
      : getCalendarClientFromTokens(calendarOrTokens as { access_token?: string; refresh_token?: string } | undefined) ?? (await getCalendarClient());
  if (!calendar) return { error: "Calendar not connected. Please connect Google Calendar in settings." };
  await calendar.events.delete({ calendarId: PRIMARY, eventId });
  return { deleted: true, eventId };
}
