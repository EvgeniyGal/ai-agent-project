# Spec: Multimodal Interface

## ADDED Requirements

### Requirement: Modality selection

The system SHALL present the user with a clear way to choose the input modality for each interaction. The available modalities SHALL be: text input, image input (upload or paste), and real-time speech. The choice SHALL be selectable per session or per message as defined by the product.

#### Scenario: User selects text input

- **WHEN** the user selects the text modality
- **THEN** the system SHALL show a text input control and SHALL send submitted text to the agent as the sole input for that turn

#### Scenario: User selects image input

- **WHEN** the user selects the image modality
- **THEN** the system SHALL allow upload or paste of one or more images and SHALL send the image(s) (with optional text) to the agent for that turn

#### Scenario: User selects real-time speech

- **WHEN** the user selects the real-time speech modality
- **THEN** the system SHALL establish a real-time voice channel (e.g. WebSocket) and SHALL stream captured audio to the server and SHALL present the user with playback or transcript of the agent response

### Requirement: Tailwind-based UI

The user-facing interface for chat, modality selection, and message display SHALL be implemented with Tailwind CSS. All interactive elements SHALL be styled consistently and SHALL be usable for the chosen modalities.

#### Scenario: Consistent styling

- **WHEN** the user views the application
- **THEN** the layout and components SHALL use Tailwind utility classes and SHALL present a single coherent visual style

### Requirement: Input handling per modality

The system SHALL accept and forward to the server: (1) plain text from the text input, (2) image data (e.g. base64 or multipart) plus optional text for image modality, (3) audio stream for real-time speech. The client SHALL NOT perform agent logic; it SHALL only capture input and send it to the backend.

#### Scenario: Text submitted

- **WHEN** the user submits text in text modality
- **THEN** the system SHALL send the text to the agent API and SHALL display the agent response in the UI

#### Scenario: Image submitted

- **WHEN** the user submits one or more images (and optional caption)
- **THEN** the system SHALL send the image(s) and optional text to the agent API and SHALL display the agent response in the UI
