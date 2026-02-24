import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { dynamicTool, jsonSchema } from "ai";

const MCP_SERVER_URL = process.env.MCP_SERVER_URL;

let cachedClient: Client | null = null;
let cachedTools: Record<string, ReturnType<typeof dynamicTool>> | null = null;

export function isMcpEnabled(): boolean {
  return Boolean(MCP_SERVER_URL?.trim());
}

async function getMcpClient(): Promise<Client | null> {
  if (!MCP_SERVER_URL?.trim()) return null;
  if (cachedClient) return cachedClient;
  try {
    const url = new URL(MCP_SERVER_URL);
    const transport = new StreamableHTTPClientTransport(url);
    const client = new Client(
      { name: "ai-agent-project", version: "0.1.0" },
      { capabilities: {} }
    );
    await client.connect(transport);
    cachedClient = client;
    return client;
  } catch (e) {
    console.error("MCP connection failed:", e);
    return null;
  }
}

function mcpResultToText(result: Awaited<ReturnType<Client["callTool"]>>): string {
  if (!result) return "No result";
  if ("content" in result && Array.isArray(result.content)) {
    return result.content
      .map((c) => (c && typeof c === "object" && "text" in c ? String(c.text) : JSON.stringify(c)))
      .filter(Boolean)
      .join("\n");
  }
  if ("toolResult" in result) return JSON.stringify(result.toolResult);
  return JSON.stringify(result);
}

export async function getMcpTools(): Promise<Record<string, unknown>> {
  if (!isMcpEnabled()) return {};
  if (cachedTools) return cachedTools;
  const client = await getMcpClient();
  if (!client) return {};
  try {
    const { tools } = await client.listTools();
    const toolMap: Record<string, ReturnType<typeof dynamicTool>> = {};
    for (const t of tools) {
      const name = t.name;
      const description = t.description ?? `MCP tool: ${name}`;
      const inputSchema = (t.inputSchema ?? { type: "object" as const, properties: {} }) as Record<string, unknown>;
      toolMap[name] = dynamicTool({
        description,
        inputSchema: jsonSchema(inputSchema),
        execute: async (args) => {
          const result = await client.callTool({
            name,
            arguments: (typeof args === "object" && args !== null ? args : {}) as Record<string, unknown>,
          });
          return { result: mcpResultToText(result) };
        },
      });
    }
    cachedTools = toolMap;
    return toolMap;
  } catch (e) {
    console.error("MCP listTools failed:", e);
    return {};
  }
}
