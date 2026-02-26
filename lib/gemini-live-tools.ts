/**
 * Tool declarations for Gemini Live API (BidiGenerateContent).
 * Uses the same tool semantics as lib/tools.ts but in the format expected by @google/genai Live config.
 */

import * as calendar from "./calendar-api";

export const LIVE_SYSTEM_PROMPT = `You are a helpful voice assistant. Be concise and clear.
- If you need to use a tool (e.g. get the current time, or calendar events), use it and then summarize the result for the user.
- For calendar: create, list, update, or delete events when the user asks. Use ISO 8601 for times (e.g. 2025-02-25T14:00:00Z).
- Keep responses brief and natural for spoken conversation.`;

/** Gemini Live API function declaration shape (subset). */
export interface LiveFunctionDeclaration {
  name: string;
  description?: string;
  parameters?: { type?: string; properties?: Record<string, unknown> };
}

export interface LiveToolContext {
  calendarTokens?: { access_token?: string; refresh_token?: string } | null;
}

/** Tools for Live API: get_current_time + Calendar (when tokens are provided, Calendar is used). */
export function getLiveToolDeclarations(): LiveFunctionDeclaration[] {
  return [
    {
      name: "get_current_time",
      description: "Returns the current date and time in ISO format. Use when the user asks for the time or date.",
      parameters: { type: "object", properties: {} },
    },
    {
      name: "create_calendar_event",
      description: "Create a calendar event. Use when the user wants to schedule or add an event.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Event title/summary" },
          start: { type: "string", description: "Start time in ISO 8601 format (e.g. 2025-02-25T14:00:00Z)" },
          end: { type: "string", description: "End time in ISO 8601 format" },
          description: { type: "string", description: "Optional event description" },
        },
      },
    },
    {
      name: "list_calendar_events",
      description: "List upcoming calendar events. Use when the user asks what's on their calendar or for their schedule.",
      parameters: {
        type: "object",
        properties: {
          timeMin: { type: "string", description: "Lower bound (ISO 8601) for event start time" },
          timeMax: { type: "string", description: "Upper bound (ISO 8601) for event end time" },
          maxResults: { type: "number", description: "Max number of events to return (default 10)" },
        },
      },
    },
    {
      name: "update_calendar_event",
      description: "Update an existing calendar event. Use when the user wants to change time, title, or details.",
      parameters: {
        type: "object",
        properties: {
          eventId: { type: "string", description: "The calendar event ID to update" },
          title: { type: "string" },
          start: { type: "string", description: "New start time in ISO 8601" },
          end: { type: "string", description: "New end time in ISO 8601" },
        },
      },
    },
    {
      name: "delete_calendar_event",
      description: "Delete a calendar event. Use when the user wants to cancel or remove an event.",
      parameters: {
        type: "object",
        properties: {
          eventId: { type: "string", description: "The calendar event ID to delete" },
        },
      },
    },
  ];
}

/** Execute a tool by name with the given args. Optional context provides calendar tokens for voice/Live. */
export async function executeLiveTool(
  name: string,
  args: Record<string, unknown>,
  context?: LiveToolContext
): Promise<Record<string, unknown>> {
  const tokens = context?.calendarTokens ?? null;

  if (name === "get_current_time") {
    return { currentTime: new Date().toISOString() };
  }

  if (name === "create_calendar_event") {
    const title = args.title as string | undefined;
    const start = args.start as string | undefined;
    const end = args.end as string | undefined;
    const description = args.description as string | undefined;
    if (!title || !start || !end) {
      return { error: "create_calendar_event requires title, start, and end." };
    }
    return calendar.createCalendarEvent({ title, start, end, description }, tokens);
  }

  if (name === "list_calendar_events") {
    const timeMin = args.timeMin as string | undefined;
    const timeMax = args.timeMax as string | undefined;
    const maxResults = args.maxResults as number | undefined;
    return calendar.listCalendarEvents({ timeMin, timeMax, maxResults }, tokens);
  }

  if (name === "update_calendar_event") {
    const eventId = args.eventId as string | undefined;
    if (!eventId) return { error: "update_calendar_event requires eventId." };
    return calendar.updateCalendarEvent(
      eventId,
      {
        title: args.title as string | undefined,
        start: args.start as string | undefined,
        end: args.end as string | undefined,
      },
      tokens
    );
  }

  if (name === "delete_calendar_event") {
    const eventId = args.eventId as string | undefined;
    if (!eventId) return { error: "delete_calendar_event requires eventId." };
    return calendar.deleteCalendarEvent(eventId, tokens);
  }

  return { error: `Unknown tool: ${name}` };
}
