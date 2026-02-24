# Spec: Google Calendar Integration

## ADDED Requirements

### Requirement: Calendar as first-class tool

Google Calendar SHALL be integrated as a first-class tool available to the agent. The system SHALL expose at least the following operations to the agent: create event, list events, update event, and delete event. Operations SHALL be performed via the Google Calendar API; the system SHALL use OAuth2 to obtain and store user credentials and SHALL never expose tokens to the client.

#### Scenario: Create event

- **WHEN** the agent invokes the create-calendar-event tool with valid parameters (e.g. title, start, end)
- **THEN** the system SHALL call the Google Calendar API to create the event in the user’s calendar and SHALL return success and event details to the agent

#### Scenario: List events

- **WHEN** the agent invokes the list-calendar-events tool (with optional time range or filters)
- **THEN** the system SHALL call the Google Calendar API to list matching events and SHALL return the list to the agent

#### Scenario: Update event

- **WHEN** the agent invokes the update-calendar-event tool with an event id and updated fields
- **THEN** the system SHALL call the Google Calendar API to update the event and SHALL return the updated event details to the agent

#### Scenario: Delete event

- **WHEN** the agent invokes the delete-calendar-event tool with an event id
- **THEN** the system SHALL call the Google Calendar API to delete the event and SHALL return success or error to the agent

### Requirement: OAuth and token handling

The system SHALL use Google OAuth2 for Calendar access. The user SHALL complete an OAuth flow before Calendar tools can be used. Tokens SHALL be stored and refreshed on the server only. If the user has not authorized Calendar, the system SHALL inform the user (via the agent or UI) that Calendar must be connected.

#### Scenario: User not connected

- **WHEN** the agent attempts a Calendar operation and no valid OAuth tokens exist for the user
- **THEN** the system SHALL return an error or prompt that the user must connect Google Calendar, and SHALL NOT expose tokens to the client

#### Scenario: Token refresh

- **WHEN** an access token has expired
- **THEN** the system SHALL attempt to refresh the token using the stored refresh token and SHALL retry the Calendar operation if refresh succeeds
