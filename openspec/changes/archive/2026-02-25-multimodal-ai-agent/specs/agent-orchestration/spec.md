# Spec: Agent Orchestration

## ADDED Requirements

### Requirement: Gemini-based orchestration

The system SHALL use the Google Gemini API (Gemini model) as the single orchestration engine for the assistant. The agent SHALL accept multimodal input (text, images, and audio when provided) and SHALL produce responses that MAY include text and/or audio. All calls to Gemini SHALL be made from the server; API keys and tokens SHALL NOT be exposed to the client.

#### Scenario: Text turn

- **WHEN** the user sends a text message
- **THEN** the server SHALL call Gemini with the text and SHALL return the model response to the client

#### Scenario: Multimodal turn

- **WHEN** the user sends a message that includes image(s) and optionally text
- **THEN** the server SHALL call Gemini with the image(s) and text and SHALL return the model response to the client

### Requirement: Tool selection and execution

The agent SHALL have access to a server-side tool registry. The system SHALL pass tool definitions (e.g. function declarations) to Gemini and SHALL execute tool calls that Gemini requests. Tool execution SHALL occur only on the server. The agent SHALL receive the tool results and SHALL continue the conversation (e.g. summarize or confirm) before returning to the user.

#### Scenario: Agent requests a tool

- **WHEN** Gemini returns a tool call in its response
- **THEN** the server SHALL execute the corresponding tool with the provided arguments and SHALL pass the result back to Gemini to produce the final user-facing response

#### Scenario: Tool result confirmed to user

- **WHEN** a tool has been executed successfully
- **THEN** the agent response returned to the user SHALL reflect the outcome (e.g. confirmation or summary) in a helpful way

### Requirement: Helpful assistant behavior

The agent SHALL behave as a helpful assistant: it SHALL answer questions, SHALL follow up when clarification is needed, and SHALL confirm or summarize the results of tool use (e.g. calendar changes) so the user understands what was done.

#### Scenario: Follow-up for clarification

- **WHEN** the user’s intent is ambiguous (e.g. “schedule a meeting” without time)
- **THEN** the agent SHALL ask a follow-up question to clarify before invoking tools

#### Scenario: Result confirmation

- **WHEN** a tool has modified data (e.g. created or updated a calendar event)
- **THEN** the agent SHALL include a clear confirmation of what was done in its response to the user
