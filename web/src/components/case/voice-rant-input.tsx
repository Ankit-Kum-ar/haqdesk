"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mic, Square, Keyboard, Sparkles, Loader2, Paperclip, Globe } from "lucide-react";
import { SAMPLE_COMPLAINTS } from "@/data/samples";
import { extractDocumentFacts, type DocumentFacts } from "@/lib/api";
import { playClickSound } from "@/lib/sound";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  { code: "hi-IN", label: "Hindi / Hinglish" },
  { code: "ta-IN", label: "Tamil" },
  { code: "te-IN", label: "Telugu" },
  { code: "kn-IN", label: "Kannada" },
  { code: "ml-IN", label: "Malayalam" },
  { code: "bn-IN", label: "Bengali" },
  { code: "mr-IN", label: "Marathi" },
  { code: "gu-IN", label: "Gujarati" },
  { code: "or-IN", label: "Odia" },
  { code: "pa-IN", label: "Punjabi" },
];

interface VoiceRantInputProps {
  isLoading: boolean;
  onSubmitText: (text: string, docFacts?: DocumentFacts | null) => void;
  onSubmitAudio: (blob: Blob, mimeType: string, docFacts?: DocumentFacts | null) => void;
  onError: (msg: string | null) => void;
}

export function VoiceRantInput({
  isLoading,
  onSubmitText,
  onSubmitAudio,
  onError,
}: VoiceRantInputProps) {
  const [mode, setMode] = useState<"voice" | "text">("voice");
  const [textInput, setTextInput] = useState("");
  const [language, setLanguage] = useState("hi-IN");
  const [docStatus, setDocStatus] = useState<string | null>(null);
  const [docFacts, setDocFacts] = useState<DocumentFacts | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);

  const LOADING_STEPS = [
    "Extracting facts (Sarvam Dictate)...",
    "Checking Indian consumer law (Prism 44ms)...",
    "Looking up Nodal Officer (150+ Brands / Cowork)...",
    "Drafting legal email (105B) & voice reply (Bulbul)...",
  ];

  useEffect(() => {
    if (!isLoading) {
      setLoadingStep(0);
      return;
    }
    const id = setInterval(() => {
      setLoadingStep((prev) => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
    }, 1800);
    return () => clearInterval(id);
  }, [isLoading, LOADING_STEPS.length]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const allowed = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(file.type)) {
      onError("Only PDF, PNG, JPEG, or WEBP invoices/tickets are supported.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onError("File size must be under 5MB.");
      return;
    }
    onError(null);
    setDocStatus(`Extracting ${file.name}...`);
    try {
      const extracted = await extractDocumentFacts(file);
      setDocFacts(extracted);
      const parts = [
        extracted.primary_brand ? `Brand: ${extracted.primary_brand}` : "",
        extracted.order_id ? `Order/PNR: ${extracted.order_id}` : "",
        extracted.amount_inr ? `Amount: INR ${extracted.amount_inr}` : "",
      ].filter(Boolean);
      setDocStatus(parts.length > 0 ? `Attached: ${parts.join(" • ")}` : `Attached: ${file.name}`);
    } catch {
      setDocStatus(`Attached: ${file.name}`);
    }
  }

  async function startRecording() {
    playClickSound();
    onError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const finalMime = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: finalMime });
        onSubmitAudio(blob, finalMime, docFacts);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      autoStopTimerRef.current = setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
          mediaRecorderRef.current.stop();
          setIsRecording(false);
        }
      }, 30000);
    } catch {
      onError(
        'Microphone permission denied. Switch to "Type Instead" or try a sample below.'
      );
    }
  }

  function stopRecording() {
    playClickSound();
    if (autoStopTimerRef.current) {
      clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-card/90 p-4 sm:p-6 space-y-5 shadow-xl shadow-black/5 backdrop-blur-sm transition-all duration-300 dark:shadow-emerald-950/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          {mode === "voice"
            ? "30s Voice Rant • Sarvam Dictate"
            : "Type Complaint • Direct Mode"}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/60 px-2 py-1">
            <Globe className="h-3 w-3 text-muted-foreground" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Select Indian language"
              className="bg-transparent font-mono text-[11px] font-medium text-foreground focus:outline-none cursor-pointer"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-card text-foreground">
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={isLoading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-secondary/60 px-2.5 py-1 font-mono text-[11px] font-medium text-foreground transition hover:bg-accent disabled:opacity-50"
          >
            <Paperclip className="h-3 w-3" />
            Attach Invoice
          </button>

          <button
            type="button"
            onClick={() => {
              playClickSound();
              setMode(mode === "voice" ? "text" : "voice");
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-secondary/60 px-2.5 py-1 font-mono text-[11px] font-medium text-foreground transition hover:bg-accent"
          >
            <Keyboard className="h-3 w-3" />
            {mode === "voice" ? "Type Instead" : "Use Mic Instead"}
          </button>
        </div>
      </div>

      {docStatus && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-[11px] text-emerald-400">
          {docStatus}
        </div>
      )}

      {mode === "voice" ? (
        <div className="flex flex-col items-center justify-center py-6 space-y-4">
          <button
            type="button"
            disabled={isLoading}
            onClick={isRecording ? stopRecording : startRecording}
            aria-label={isRecording ? "Stop recording" : "Start recording"}
            className={cn(
              "flex h-20 w-20 cursor-pointer items-center justify-center rounded-full border transition-all duration-300 active:scale-95 disabled:opacity-50",
              isRecording
                ? "animate-pulse border-red-500/60 bg-red-500 text-white shadow-[0_0_32px_-4px_rgba(239,68,68,0.6)]"
                : "border-border bg-primary text-primary-foreground shadow-[0_8px_30px_rgba(0,0,0,0.12)] dark:shadow-[0_0_30px_-6px_rgba(255,255,255,0.25)] hover:scale-105"
            )}
          >
            {isLoading ? (
              <Loader2 className="h-7 w-7 animate-spin" />
            ) : isRecording ? (
              <Square className="h-6 w-6 fill-current" />
            ) : (
              <Mic className="h-7 w-7" />
            )}
          </button>

          <p className="font-mono text-xs text-muted-foreground text-center">
            {isLoading
              ? LOADING_STEPS[loadingStep]
              : isRecording
                ? "Recording... tap to stop & analyze (30s max)"
                : "Tap to speak in Hindi, Hinglish, or English"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <textarea
            rows={3}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="e.g. Bhai meri IndiGo flight cancel ho gayi 8400 rupay ki, woh voucher force kar rahe hain..."
            className="w-full rounded-lg border border-input bg-background p-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none"
          />
          <button
            type="button"
            disabled={isLoading || !textInput.trim()}
            onClick={() => {
              playClickSound();
              onSubmitText(textInput, docFacts);
            }}
            className="w-full cursor-pointer rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
          >
            {isLoading ? "Analyzing..." : "Analyze Complaint"}
          </button>
        </div>
      )}

      <div className="border-t border-dotted border-border pt-4 space-y-2.5">
        <span className="block font-mono text-[11px] text-muted-foreground">
          No mic handy? Try a 1-click judge sample:
        </span>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_COMPLAINTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={isLoading}
              onClick={() => {
                playClickSound();
                setMode("text");
                setTextInput(sample.text);
                onSubmitText(sample.text);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-secondary/60 px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-accent active:scale-95 disabled:opacity-50"
            >
              <Sparkles className="h-3 w-3 text-amber-500" />
              {sample.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
