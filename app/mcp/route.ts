import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * MCP server at /mcp (Streamable HTTP).
 * Use MCP_SERVER_URL=http://localhost:3000/mcp to connect the chat agent to this server.
 * Registers a no-op tool so that tools/list is available (McpServer only wires tools/list when at least one tool exists).
 */
async function handleMcp(req: NextRequest) {
  const transport = new WebStandardStreamableHTTPServerTransport();
  const server = new McpServer(
    { name: "ai-agent-project-mcp", version: "0.1.0" },
    { capabilities: {} }
  );
  server.registerTool(
    "noop",
    {
      title: "No-op",
      description: "Placeholder so tools/list is enabled. Does nothing.",
    },
    async () => ({ content: [{ type: "text" as const, text: "ok" }] })
  );
  await server.connect(transport);
  return transport.handleRequest(req);
}

export async function GET(req: NextRequest) {
  return handleMcp(req);
}

export async function POST(req: NextRequest) {
  return handleMcp(req);
}

export async function DELETE(req: NextRequest) {
  return handleMcp(req);
}
