"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import { Copy, Check, Mail, ExternalLink, Volume2, Play, Pause, Clock, CalendarPlus } from "lucide-react";
import { markCaseSent } from "@/lib/api";
import type { CaseAnalysisResult } from "@/types/case";

interface CaseActionBarProps {
  data: CaseAnalysisResult;
}

function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function CaseActionBar({ data }: CaseActionBarProps) {
  const [orderId, setOrderId] = useState(data.extracted?.order_id ?? "");
  const [amountInr, setAmountInr] = useState(
    data.extracted?.amount_inr ? String(data.extracted.amount_inr) : ""
  );
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedNch, setCopiedNch] = useState(false);
  const [slaEmail, setSlaEmail] = useState("");
  const [slaTriggerAt, setSlaTriggerAt] = useState<string | null>(data.sla_trigger_at ?? null);
  const [slaLoading, setSlaLoading] = useState(false);
  const [slaError, setSlaError] = useState<string | null>(null);
  const [countdownText, setCountdownText] = useState<string>("");

  const waveformRef = useRef<HTMLDivElement | null>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!data.audio_base64 || !waveformRef.current) return;

    const ws = WaveSurfer.create({
      container: waveformRef.current,
      waveColor: "rgba(161, 161, 170, 0.35)",
      progressColor: "#10b981",
      cursorColor: "#34d399",
      cursorWidth: 2,
      barWidth: 2,
      barGap: 2,
      barRadius: 2,
      height: 36,
      url: `data:audio/wav;base64,${data.audio_base64}`,
    });

    ws.on("ready", (dur) => setDuration(dur));
    ws.on("audioprocess", (time) => setCurrentTime(time));
    ws.on("seeking", (time) => setCurrentTime(time));
    ws.on("play", () => setIsPlaying(true));
    ws.on("pause", () => setIsPlaying(false));
    ws.on("finish", () => {
      setIsPlaying(false);
      setCurrentTime(0);
    });

    wavesurferRef.current = ws;

    return () => {
      ws.destroy();
      wavesurferRef.current = null;
    };
  }, [data.audio_base64]);

  const toEmail =
    data.nodal_officer?.nodal_email ||
    data.nodal_officer?.grievance_email ||
    "";
  const subject =
    data.draft_subject ||
    `Formal Grievance: ${data.extracted?.primary_brand ?? "Consumer Dispute"}`;

  const liveBody = useMemo(() => {
    let body = data.draft_body || "";
    if (orderId.trim()) {
      body = body.replace(/\[ENTER ORDER ID\]/gi, orderId.trim());
    }
    if (amountInr.trim()) {
      body = body.replace(/\[ENTER AMOUNT\]/gi, `INR ${amountInr.trim()}`);
    }
    return body.slice(0, 1000);
  }, [data.draft_body, orderId, amountInr]);

  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    toEmail
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(liveBody)}`;

  const mailtoUrl = `mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(liveBody)}`;

  const togglePlay = () => {
    if (wavesurferRef.current) {
      wavesurferRef.current.playPause();
      return;
    }

    if (data.spoken_summary && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(data.spoken_summary);
      utter.lang = data.extracted?.detected_language || "hi-IN";
      utter.onend = () => setIsPlaying(false);
      setIsPlaying(true);
      window.speechSynthesis.speak(utter);
    }
  };

  const handleCopyEmail = async () => {
    await navigator.clipboard.writeText(`To: ${toEmail}\nSubject: ${subject}\n\n${liveBody}`);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyNch = async () => {
    const packetText = data.nch_packet_json
      ? JSON.stringify(
          {
            ...data.nch_packet_json,
            order_id: orderId.trim() || data.nch_packet_json.order_id,
            amount_inr: amountInr.trim()
              ? Number(amountInr.trim())
              : data.nch_packet_json.amount_inr,
          },
          null,
          2
        )
      : liveBody;
    await navigator.clipboard.writeText(packetText);
    setCopiedNch(true);
    setTimeout(() => setCopiedNch(false), 2000);
  };

  useEffect(() => {
    if (!slaTriggerAt) return;
    const update = () => {
      const diff = Math.max(0, new Date(slaTriggerAt).getTime() - Date.now());
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setCountdownText(
        `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs
          .toString()
          .padStart(2, "0")}`
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [slaTriggerAt]);

  if (data.gate !== "GREEN") return null;

  return (
    <div className="mt-6 space-y-5 rounded-2xl border border-border bg-card p-6 shadow-sm">
      {(data.spoken_summary || data.audio_base64) && (
        <div className="rounded-xl border border-border bg-background/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <Volume2 className="h-4 w-4" />
              <span>Voice Summary</span>
            </div>
            <div className="flex items-center gap-2">
              {data.extracted?.detected_language && (
                <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {data.extracted.detected_language}
                </span>
              )}
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                Bulbul v4 Flash
              </span>
            </div>
          </div>

          {data.spoken_summary && (
            <p className="text-sm text-foreground leading-relaxed">{data.spoken_summary}</p>
          )}

          <div className="flex items-center gap-3.5 rounded-xl border border-border bg-card px-4 py-3">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause voice summary" : "Play voice summary"}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 shadow-sm transition hover:bg-emerald-400 cursor-pointer"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
            </button>

            <div className="flex-1 min-w-0">
              {data.audio_base64 ? (
                <div ref={waveformRef} className="w-full cursor-pointer" />
              ) : (
                <p className="text-xs text-muted-foreground">
                  Click Play to hear voice summary
                </p>
              )}
            </div>

            <span className="shrink-0 text-[11px] font-mono text-muted-foreground">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Order / PNR / Ticket ID (Live Update)
          </label>
          <input
            type="text"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="e.g. PNR6E9482"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Amount (INR)
          </label>
          <input
            type="number"
            value={amountInr}
            onChange={(e) => setAmountInr(e.target.value)}
            placeholder="e.g. 8400"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      {liveBody && (
        <div className="rounded-xl border border-border bg-background/60 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">{subject}</span>
            <span>{liveBody.length}/1000 chars</span>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs text-muted-foreground leading-relaxed">
            {liveBody}
          </pre>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <a
          href={gmailUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Open in Gmail Web
        </a>
        <a
          href={mailtoUrl}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted"
        >
          <Mail className="h-3.5 w-3.5" />
          Open Mail App
        </a>
        <button
          type="button"
          onClick={handleCopyEmail}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted cursor-pointer"
        >
          {copiedEmail ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedEmail ? "Copied Email" : "1-Click Copy Email"}
        </button>
        <button
          type="button"
          onClick={handleCopyNch}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted cursor-pointer"
        >
          {copiedNch ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedNch ? "Copied NCH Packet" : "Copy NCH Packet"}
        </button>
      </div>

      {data.public_slug && (
        <div className="rounded-xl border border-border bg-background/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
              <Clock className="h-4 w-4" />
              <span>I&apos;ve Sent This — 48h SLA Follow-Up Timer</span>
            </div>
            {slaTriggerAt && (
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-400">
                {countdownText} left
              </span>
            )}
          </div>

          {slaTriggerAt ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                48-hour acknowledgement &amp; 7-day appellate reminders scheduled
                {slaEmail ? (
                  <>
                    {" "}for <span className="font-mono text-foreground">{slaEmail}</span>
                  </>
                ) : null}
                .
              </p>
              <button
                type="button"
                onClick={() => {
                  const start = new Date(slaTriggerAt);
                  const end = new Date(start.getTime() + 30 * 60000);
                  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
                  const brand = data.extracted?.primary_brand ?? "Consumer";
                  const ics = [
                    "BEGIN:VCALENDAR",
                    "VERSION:2.0",
                    "BEGIN:VEVENT",
                    `DTSTART:${fmt(start)}`,
                    `DTEND:${fmt(end)}`,
                    `SUMMARY:HaqDesk 48h SLA Follow-Up: ${brand}`,
                    `DESCRIPTION:Check if ${brand} replied. If not, escalate to Appellate Authority or NCH (1915).`,
                    "END:VEVENT",
                    "END:VCALENDAR",
                  ].join("\r\n");
                  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `haqdesk-48h-reminder-${data.public_slug}.ics`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                <CalendarPlus className="h-3.5 w-3.5 text-amber-400" />
                Add 48h Reminder to Calendar (.ics)
              </button>
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!slaEmail.trim() || !data.public_slug) return;
                setSlaLoading(true);
                setSlaError(null);
                try {
                  const res = await markCaseSent(data.public_slug, slaEmail.trim());
                  setSlaTriggerAt(res.trigger_at);
                } catch (err) {
                  setSlaError(err instanceof Error ? err.message : "Failed to start timer");
                } finally {
                  setSlaLoading(false);
                }
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="email"
                required
                value={slaEmail}
                onChange={(e) => setSlaEmail(e.target.value)}
                placeholder="Enter your email for 48h follow-up reminder..."
                className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <button
                type="submit"
                disabled={slaLoading}
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
              >
                {slaLoading ? "Scheduling..." : "Start 48h SLA Timer"}
              </button>
            </form>
          )}
          {slaError && <p className="text-xs text-destructive">{slaError}</p>}
        </div>
      )}
    </div>
  );
}
