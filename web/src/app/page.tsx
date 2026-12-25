'use client';

import React, { useRef, useState } from 'react';
import { Mic, Square, Sparkles, Keyboard, Loader2, Shield } from 'lucide-react';
import { CaseAnalysisResult, CasePreviewCard } from './components/CasePreviewCard';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
const SAMPLE_INDIGO_TEXT =
  'Bhai meri IndiGo flight cancel ho gayi 8400 rupay ki, woh cash refund ki jagah voucher force kar rahe hain';

export default function HomePage() {
  const [mode, setMode] = useState<'voice' | 'text'>('voice');
  const [textInput, setTextInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CaseAnalysisResult | null>(null);
  const [lastText, setLastText] = useState<string>('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function analyzeText(text: string, brandOverride?: string) {
    setIsLoading(true);
    setError(null);
    setLastText(text);
    try {
      const res = await fetch(`${API_BASE}/api/cases/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          ...(brandOverride ? { brand_override: brandOverride } : {}),
        }),
      });
      if (!res.ok) {
        throw new Error(`API error (${res.status})`);
      }
      const data: CaseAnalysisResult = await res.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze complaint');
    } finally {
      setIsLoading(false);
    }
  }

  async function analyzeAudio(blob: Blob, mimeType: string) {
    setIsLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('audio', blob, 'rant.webm');
      const res = await fetch(`${API_BASE}/api/cases/analyze`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        throw new Error(`API error (${res.status})`);
      }
      const data: CaseAnalysisResult = await res.json();
      if (data.extracted?.raw_text) {
        setLastText(data.extracted.raw_text);
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to process audio (${mimeType})`);
    } finally {
      setIsLoading(false);
    }
  }

  async function startRecording() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        if (autoStopTimerRef.current) {
          clearTimeout(autoStopTimerRef.current);
          autoStopTimerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        const finalMime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMime });
        if (blob.size > 5 * 1024 * 1024) {
          setError('Audio exceeds 5MB limit. Please keep your recording under 30 seconds.');
          return;
        }
        analyzeAudio(blob, finalMime);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      autoStopTimerRef.current = setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
          setIsRecording(false);
        }
      }, 30_000);
    } catch {
      setError('Microphone permission denied. Switch to "Type Instead" or try the sample.');
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center px-4 py-12">
      <div className="w-full max-w-2xl space-y-8">
        <header className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300">
            <Shield className="h-3.5 w-3.5" />
            Zero Bank Logins • Zero Sensitive Uploads
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
            HaqDesk
          </h1>
          <p className="text-zinc-400 text-base sm:text-lg max-w-xl mx-auto">
            Turn a 30s Hinglish rant into a legally cited Nodal Officer escalation.
          </p>
        </header>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              {mode === 'voice' ? '30s Voice Rant (Sarvam Dictate)' : 'Type Your Complaint'}
            </span>
            <button
              type="button"
              onClick={() => setMode(mode === 'voice' ? 'text' : 'voice')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300 cursor-pointer"
            >
              <Keyboard className="h-3.5 w-3.5" />
              {mode === 'voice' ? 'Type Instead' : 'Use Mic Instead'}
            </button>
          </div>

          {mode === 'voice' ? (
            <div className="flex flex-col items-center justify-center py-6 space-y-4">
              <button
                type="button"
                disabled={isLoading}
                onClick={isRecording ? stopRecording : startRecording}
                className={`h-24 w-24 rounded-full flex items-center justify-center transition shadow-lg cursor-pointer ${
                  isRecording
                    ? 'bg-red-500 hover:bg-red-600 animate-pulse'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950'
                } disabled:opacity-50`}
              >
                {isLoading ? (
                  <Loader2 className="h-9 w-9 animate-spin" />
                ) : isRecording ? (
                  <Square className="h-8 w-8 fill-current" />
                ) : (
                  <Mic className="h-9 w-9" />
                )}
              </button>
              <p className="text-sm text-zinc-400">
                {isLoading
                  ? 'Analyzing via Sarvam Dictate + Prism...'
                  : isRecording
                    ? 'Recording... tap to stop & analyze'
                    : 'Tap to speak in Hindi, Hinglish, or English'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                rows={4}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="e.g. Bhai meri IndiGo flight cancel ho gayi 8400 rupay ki..."
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={isLoading || !textInput.trim()}
                onClick={() => analyzeText(textInput)}
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 py-2.5 text-sm font-semibold text-zinc-950 transition cursor-pointer"
              >
                {isLoading ? 'Analyzing...' : 'Analyze Complaint'}
              </button>
            </div>
          )}

          <div className="border-t border-zinc-800 pt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-zinc-500">No mic handy? Try a live sample:</span>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setMode('text');
                setTextInput(SAMPLE_INDIGO_TEXT);
                analyzeText(SAMPLE_INDIGO_TEXT);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 hover:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Try IndiGo ₹8,400 Forced Voucher
            </button>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        {result && (
          <CasePreviewCard
            result={result}
            onSelectBrand={(brand) => {
              if (lastText) {
                analyzeText(lastText, brand);
              }
            }}
          />
        )}
      </div>
    </main>
  );
}
