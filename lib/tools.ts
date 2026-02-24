import { tool } from "ai";
import { z } from "zod";
import * as calendar from "./calendar-api";

/**
 * Base tools (no auth required).
 */
const coreTools = {
  get_current_time: tool({
    description: "Returns the current date and time in ISO format. Use when the user asks for the time or date.",
    inputSchema: z.object({}),
    execute: async () => {
      return { currentTime: new Date().toISOString() };
    },
  }),
};

/**
 * Google Calendar tools. Require OAuth; return error message if user has not connected Calendar.
 */
export const calendarTools = {
  create_calendar_event: tool({
    description: "Create a calendar event. Use when the user wants to schedule or add an event.",
    inputSchema: z.object({
      title: z.string().describe("Event title/summary"),
      start: z.string().describe("Start time in ISO 8601 format (e.g. 2025-02-25T14:00:00Z)"),
      end: z.string().describe("End time in ISO 8601 format"),
      description: z.string().optional().describe("Optional event description"),
    }),
    execute: async ({ title, start, end, description }) => calendar.createCalendarEvent({ title, start, end, description }),
  }),
  list_calendar_events: tool({
    description: "List upcoming calendar events. Use when the user asks what's on their calendar or for their schedule.",
    inputSchema: z.object({
      timeMin: z.string().optional().describe("Lower bound (ISO 8601) for event start time"),
      timeMax: z.string().optional().describe("Upper bound (ISO 8601) for event end time"),
      maxResults: z.number().optional().describe("Max number of events to return (default 10)"),
    }),
    execute: async (params) => calendar.listCalendarEvents(params),
  }),
  update_calendar_event: tool({
    description: "Update an existing calendar event. Use when the user wants to change time, title, or details.",
    inputSchema: z.object({
      eventId: z.string().describe("The calendar event ID to update"),
      title: z.string().optional(),
      start: z.string().optional().describe("New start time in ISO 8601"),
      end: z.string().optional().describe("New end time in ISO 8601"),
    }),
    execute: async ({ eventId, title, start, end }) => calendar.updateCalendarEvent(eventId, { title, start, end }),
  }),
  delete_calendar_event: tool({
    description: "Delete a calendar event. Use when the user wants to cancel or remove an event.",
    inputSchema: z.object({
      eventId: z.string().describe("The calendar event ID to delete"),
    }),
    execute: async ({ eventId }) => calendar.deleteCalendarEvent(eventId),
  }),
};

export const baseTools = {
  ...coreTools,
  ...calendarTools,
};
