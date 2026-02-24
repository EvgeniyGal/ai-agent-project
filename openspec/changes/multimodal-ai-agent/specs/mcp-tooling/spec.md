# Spec: MCP Tooling

## ADDED Requirements

### Requirement: Optional MCP client

The system MAY integrate an MCP (Model Context Protocol) client that connects to one or more external MCP servers. When enabled, tools exposed by those MCP servers SHALL be discoverable and invokable by the agent in the same way as built-in tools (e.g. Google Calendar). MCP integration SHALL be optional; the application SHALL function fully without any MCP server configured.

#### Scenario: MCP disabled

- **WHEN** no MCP server is configured or MCP is disabled
- **THEN** the agent SHALL have access only to built-in tools (e.g. Calendar), and SHALL operate without error

#### Scenario: MCP tools available

- **WHEN** one or more MCP servers are configured and connected
- **THEN** the agent SHALL be able to list and invoke tools provided by those servers, and SHALL receive tool results to include in the conversation

### Requirement: MCP tool execution on server

All MCP tool discovery and invocation SHALL occur on the server. The client SHALL NOT connect directly to MCP servers. The server SHALL translate agent tool-call requests into MCP protocol calls and SHALL return MCP tool results to the orchestration layer.

#### Scenario: Agent calls MCP tool

- **WHEN** the agent requests a tool that is provided by an MCP server
- **THEN** the server SHALL call the MCP server with the appropriate request and SHALL pass the response back to the agent to form the user-facing reply
