"use client";

import { useCallback, useRef, useState } from "react";

const WS_URL =
  typeof window !== "undefined"
    ? process.env.NEXT_PUBLIC_VOICE_WS_URL ||
      `ws://${window.location.hostname}:3001`
    : "";

type LiveStatus = "idle" | "connecting" | "listening" | "speaking" | "error";

export function VoicePanelLive() {
  const [status, setStatus] = useState<LiveStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string | null>(null);
  const SAMPLE_RATE = 24000;
  const PLAY_CHUNK_SAMPLES = 2048; // ~85ms at 24kHz – larger chunks reduce glitches
  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextPlayTimeRef = useRef(0);
  const audioQueueRef = useRef<Float32Array[]>([]);
  const audioQueueLengthRef = useRef(0);

  const drainAudioQueue = useCallback((ctx: AudioContext, flush: boolean) => {
    const queue = audioQueueRef.current;
    let total = audioQueueLengthRef.current;
    if (total === 0) return;
    const toPlay = flush ? total : Math.min(PLAY_CHUNK_SAMPLES, total);
    if (!flush && toPlay < PLAY_CHUNK_SAMPLES) return;
    const out = new Float32Array(toPlay);
    let written = 0;
    while (written < toPlay && queue.length > 0) {
      const chunk = queue[0]!;
      const take = Math.min(chunk.length, toPlay - written);
      out.set(chunk.subarray(0, take), written);
      written += take;
      if (take >= chunk.length) {
        queue.shift();
      } else {
        queue[0] = chunk.subarray(take);
      }
    }
    audioQueueLengthRef.current -= toPlay;
    const buffer = ctx.createBuffer(1, toPlay, SAMPLE_RATE);
    buffer.getChannelData(0).set(out);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    const now = ctx.currentTime;
    const start = Math.max(now, nextPlayTimeRef.current);
    source.start(start);
    source.stop(start + buffer.duration);
    nextPlayTimeRef.current = start + buffer.duration;
  }, []);

  const enqueueAudioChunk = useCallback(
    (ctx: AudioContext, base64: string) => {
      try {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const samples = new Int16Array(bytes.buffer);
        const float32 = new Float32Array(samples.length);
        for (let i = 0; i < samples.length; i++)
          float32[i] = samples[i]! / 32768;
        audioQueueRef.current.push(float32);
        audioQueueLengthRef.current += float32.length;
        drainAudioQueue(ctx, false);
      } catch (_) {}
    },
    [drainAudioQueue]
  );

  const startLive = useCallback(async () => {
    setError(null);
    setTranscript(null);
    audioQueueRef.current = [];
    audioQueueLengthRef.current = 0;
    nextPlayTimeRef.current = 0;
    if (!WS_URL) {
      setError("Voice WebSocket URL not configured");
      setStatus("error");
      return;
    }
    try {
      setStatus("connecting");
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        setStatus("connecting");
      };

      const startMicCapture = (socket: WebSocket) => {
        navigator.mediaDevices
          .getUserMedia({ audio: { channelCount: 1 } })
          .then((stream) => {
            streamRef.current = stream;
            const ctx = new AudioContext();
            audioContextRef.current = ctx;
            const source = ctx.createMediaStreamSource(stream);
            const processor = ctx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;
            const inputRate = ctx.sampleRate;
            const targetRate = 16000;
            const ratio = inputRate / targetRate;
            processor.onaudioprocess = (e) => {
              if (socket.readyState !== WebSocket.OPEN) return;
              const input = e.inputBuffer.getChannelData(0);
              let samples: Float32Array;
              if (ratio > 1.01) {
                const outLen = Math.floor(input.length / ratio);
                samples = new Float32Array(outLen);
                for (let i = 0; i < outLen; i++) {
                  const src = i * ratio;
                  const j = Math.floor(src);
                  const f = src - j;
                  samples[i] = (1 - f) * input[j]! + f * (input[j + 1] ?? input[j]!);
                }
              } else {
                samples = input;
              }
              const pcm16 = new Int16Array(samples.length);
              for (let i = 0; i < samples.length; i++)
                pcm16[i] = Math.max(-32768, Math.min(32767, samples[i]! * 32768));
              let binary = "";
              for (let i = 0; i < pcm16.length; i++) {
                const b = pcm16[i]!;
                binary += String.fromCharCode(b & 0xff, (b >> 8) & 0xff);
              }
              socket.send(JSON.stringify({ type: "audio", data: btoa(binary) }));
            };
            source.connect(processor);
            processor.connect(ctx.createMediaStreamDestination());
            setStatus("listening");
          })
          .catch((e) => {
            setError(e instanceof Error ? e.message : "Microphone failed");
            setStatus("error");
          });
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string);
          if (msg.type === "connected") {
            startMicCapture(ws);
            fetch("/api/auth/calendar-tokens", { credentials: "include" })
              .then((r) => r.json())
              .then((data) => {
                if (data?.tokens && ws.readyState === WebSocket.OPEN) {
                  ws.send(JSON.stringify({ type: "calendar_tokens", tokens: data.tokens }));
                }
              })
              .catch(() => {});
            return;
          }
          if (msg.type === "audio" && msg.data && audioContextRef.current) {
            setStatus("speaking");
            enqueueAudioChunk(audioContextRef.current, msg.data);
          }
          if (msg.type === "text" && msg.text) setTranscript((t) => (t ? t + msg.text : msg.text));
          if (msg.type === "turnComplete") {
            if (audioContextRef.current) drainAudioQueue(audioContextRef.current, true);
            setStatus("listening");
          }
          if (msg.type === "error") {
            setError(msg.message ?? "Server error");
            setStatus("error");
          }
          if (msg.type === "closed") setStatus("idle");
        } catch (_) {}
      };

      ws.onerror = () => {
        setError(
          "Could not connect to the voice server. Start it in a separate terminal: npm run voice:server"
        );
        setStatus("error");
      };
      ws.onclose = () => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        processorRef.current?.disconnect();
        audioContextRef.current?.close();
        wsRef.current = null;
        if (status === "connecting" || status === "listening" || status === "speaking")
          setStatus("idle");
      };
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to connect");
      setStatus("error");
    }
  }, [enqueueAudioChunk, drainAudioQueue, status]);

  const stopLive = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "end" }));
      ws.close();
    }
    wsRef.current = null;
    audioQueueRef.current = [];
    audioQueueLengthRef.current = 0;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    processorRef.current?.disconnect();
    audioContextRef.current?.close();
    setStatus("idle");
  }, []);

  const isActive = status === "listening" || status === "speaking";

  return (
    <div className="space-y-2">
      <p className="text-xs text-gray-500">
        Live: real-time voice with Gemini Live API. Start the voice server with{" "}
        <code className="bg-gray-100 px-1 rounded">npm run voice:server</code>.
        Connect Google Calendar in settings to create, list, and manage events by voice.
      </p>
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={isActive ? stopLive : startLive}
          disabled={status === "connecting"}
          className="rounded-lg px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isActive ? "End Live" : "Start Live"}
        </button>
        <span className="text-sm text-gray-600">
          {status === "connecting"
            ? "Connecting…"
            : status === "listening"
              ? "Listening…"
              : status === "speaking"
                ? "Speaking…"
                : status === "error"
                  ? "Error"
                  : "Idle"}
        </span>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {transcript && (
        <div className="rounded-lg bg-gray-100 p-3 text-sm text-gray-900">
          <p className="font-medium text-gray-600 mb-1">Transcript:</p>
          <p className="whitespace-pre-wrap">{transcript}</p>
        </div>
      )}
    </div>
  );
}
