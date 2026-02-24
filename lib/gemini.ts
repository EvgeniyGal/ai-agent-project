import { createGoogleGenerativeAI } from "@ai-sdk/google";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey && typeof window === "undefined") {
  console.warn("GEMINI_API_KEY is not set. Agent routes will fail.");
}

export const google = createGoogleGenerativeAI({
  apiKey: apiKey ?? "",
});

const modelId = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";

export function getModel() {
  return google(modelId);
}
