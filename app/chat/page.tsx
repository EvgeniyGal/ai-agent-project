"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { VoicePanel } from "@/components/VoicePanel";
import { VoicePanelLive } from "@/components/VoicePanelLive";

type Modality = "text" | "image" | "voice";

type VoiceMode = "one-shot" | "live";

export default function ChatPage() {
  const [modality, setModality] = useState<Modality>("text");
  const [voiceMode, setVoiceMode] = useState<VoiceMode>("one-shot");
  const [input, setInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { messages, sendMessage, status, error, clearError } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });

  const isLoading = status === "submitted" || status === "streaming";

  const handleTextSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const text = input.trim();
      if (!text || isLoading) return;
      sendMessage({ text });
      setInput("");
    },
    [input, isLoading, sendMessage]
  );

  const handleImageUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const fileList = e.target.files;
      if (!fileList?.length || !fileList[0].type.startsWith("image/")) return;
      const caption = input.trim() || "What's in this image?";
      sendMessage({
        text: caption,
        files: fileList,
      });
      setInput("");
      e.target.value = "";
    },
    [input, sendMessage]
  );

  return (
    <div className="flex flex-col h-screen max-w-3xl mx-auto bg-white border-x border-gray-200">
      <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50">
        <h1 className="text-lg font-semibold text-gray-900">AI Agent</h1>
        <Link
          href="/api/auth/google"
          className="text-sm text-blue-600 hover:underline"
        >
          Connect Calendar
        </Link>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <p className="text-gray-500 text-center py-8">
            Choose an input mode and send a message. You can type, attach an image, or use voice.
          </p>
        )}
        {messages.map((m) => {
          const parts = Array.isArray(m.parts) ? m.parts : [];
          const textContent = parts
            .filter((part: { type?: string; text?: string }) => part.type === "text" && part.text != null)
            .map((part: { text?: string }) => part.text)
            .join("");
          const fallbackContent =
            textContent ||
            (typeof (m as { content?: unknown }).content === "string"
              ? (m as { content: string }).content
              : "");
          return (
            <div
              key={m.id}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`rounded-lg px-4 py-2 max-w-[85%] ${
                  m.role === "user"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-900"
                }`}
              >
                <div className="whitespace-pre-wrap break-words">
                  {fallbackContent || "\u00a0"}
                </div>
              </div>
            </div>
          );
        })}
        {error && (
          <div className="rounded-lg px-4 py-2 bg-red-50 text-red-800 text-sm flex items-center justify-between">
            <span>{error.message}</span>
            <button type="button" onClick={clearError} className="underline">Dismiss</button>
          </div>
        )}
        {isLoading && (
          <div className="flex justify-start">
            <div className="rounded-lg px-4 py-2 bg-gray-100 text-gray-500">
              Thinking…
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="flex gap-2 mb-2">
          {(["text", "image", "voice"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModality(m)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium ${
                modality === m
                  ? "bg-gray-800 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {m === "text" ? "Text" : m === "image" ? "Image" : "Voice"}
            </button>
          ))}
        </div>
        {modality === "text" && (
          <form onSubmit={handleTextSubmit} className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message…"
              className="flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          </form>
        )}
        {modality === "image" && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Select image
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Optional caption"
              className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isLoading}
            />
          </div>
        )}
        {modality === "voice" && (
          <div className="space-y-4">
            <div className="flex gap-2 border-b border-gray-200 pb-2">
              <button
                type="button"
                onClick={() => setVoiceMode("one-shot")}
                className={`px-3 py-1.5 rounded text-sm font-medium ${
                  voiceMode === "one-shot"
                    ? "bg-gray-800 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                One-shot
              </button>
              <button
                type="button"
                onClick={() => setVoiceMode("live")}
                className={`px-3 py-1.5 rounded text-sm font-medium ${
                  voiceMode === "live"
                    ? "bg-gray-800 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                Live (Gemini Live API)
              </button>
            </div>
            {voiceMode === "one-shot" ? <VoicePanel /> : <VoicePanelLive />}
          </div>
        )}
      </div>
    </div>
  );
}
