import { streamText, stepCountIs, convertToModelMessages } from "ai";
import { getModel } from "@/lib/gemini";
import { baseTools } from "@/lib/tools";
import { getMcpTools } from "@/lib/mcp";

export const maxDuration = 30;

const SYSTEM_PROMPT = `You are a helpful assistant. Be concise and clear.
- If you need to use a tool (e.g. get the current time, or later calendar), use it and then summarize the result for the user.
- If something is unclear, ask a short follow-up question.
- When a tool has changed something (e.g. created or updated an event), confirm clearly what was done.`;

export async function POST(req: Request) {
  const body = await req.json();
  const rawMessages = body.messages;
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    return new Response("Bad Request", { status: 400 });
  }
  const mcpTools = await getMcpTools();
  const agentTools = { ...baseTools, ...mcpTools };
  const messages = await convertToModelMessages(rawMessages, { tools: agentTools });

  const result = streamText({
    model: getModel(),
    system: SYSTEM_PROMPT,
    messages,
    tools: agentTools,
    stopWhen: stepCountIs(5),
  });

  return result.toUIMessageStreamResponse();
}
