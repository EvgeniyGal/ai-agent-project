"use client";

import { useCallback, useRef, useState } from "react";

type VoiceStatus = "idle" | "connecting" | "recording" | "processing" | "error";

export function VoicePanel({
  onTranscript,
}: {
  onTranscript?: (user: string, assistant: string) => void;
}) {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [lastResponse, setLastResponse] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = useCallback(async () => {
    setError(null);
    setLastResponse(null);
    try {
      setStatus("connecting");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (chunksRef.current.length === 0) {
          setStatus("idle");
          return;
        }
        setStatus("processing");
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = (reader.result as string).split(",")[1];
          if (!base64) {
            setError("Failed to encode audio");
            setStatus("idle");
            return;
          }
          try {
            const res = await fetch("/api/voice", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ audio: base64, mimeType }),
            });
            const data = await res.json();
            if (!res.ok) {
              setError(data.error || data.details || "Voice request failed");
              setStatus("error");
              return;
            }
            setLastResponse(data.text ?? "");
            onTranscript?.("[voice]", data.text ?? "");
            setStatus("idle");
          } catch (e) {
            setError(e instanceof Error ? e.message : "Request failed");
            setStatus("error");
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start(100);
      setStatus("recording");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Microphone access denied");
      setStatus("error");
    }
  }, [onTranscript]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && status === "recording") {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
  }, [status]);

  const statusLabel =
    status === "connecting"
      ? "Connecting…"
      : status === "recording"
        ? "Listening… (click Stop when done)"
        : status === "processing"
          ? "Processing…"
          : status === "error"
            ? "Error"
            : "Voice";

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={status === "recording" ? stopRecording : startRecording}
          disabled={status === "connecting" || status === "processing"}
          className="rounded-lg px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {status === "recording" ? "Stop" : "Start"}
        </button>
        <span className="text-sm text-gray-600">{statusLabel}</span>
      </div>
      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
      {lastResponse && (
        <div className="rounded-lg bg-gray-100 p-3 text-sm text-gray-900">
          <p className="font-medium text-gray-600 mb-1">Assistant:</p>
          <p className="whitespace-pre-wrap">{lastResponse}</p>
        </div>
      )}
    </div>
  );
}
