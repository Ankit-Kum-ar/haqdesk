"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Scale,
  Mail,
  Copy,
  Check,
  ArrowLeft,
  Clock,
} from "lucide-react";
import { playClickSound } from "@/lib/sound";
import type { CaseAnalysisResult } from "@/types/case";

interface CaseFlowTimelineProps {
  data: CaseAnalysisResult;
}

export function CaseFlowTimeline({ data }: CaseFlowTimelineProps) {
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  const copyEmail = async (email: string) => {
    playClickSound();
    await navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(null), 1500);
  };

  const brand =
    data.nodal_officer?.brand_name ??
    data.extracted?.primary_brand ??
    "the company";
  const amount = data.extracted?.amount_inr
    ? `₹${data.extracted.amount_inr.toLocaleString("en-IN")}`
    : null;

  const contacts = data.nodal_officer
    ? [
        {
          role: "1. Start here — Grievance Officer",
          email: data.nodal_officer.grievance_email,
        },
        ...(data.nodal_officer.nodal_email
          ? [
              {
                role: "2. If no reply in 48h — Nodal Officer",
                email: data.nodal_officer.nodal_email,
              },
            ]
          : []),
        ...(data.nodal_officer.appellate_email
          ? [
              {
                role: "3. Final escalation — Appellate Authority",
                email: data.nodal_officer.appellate_email,
              },
            ]
          : []),
      ]
    : [];

  return (
    <div className="space-y-8">
      {/* Top Bar + Executive Summary (Hero Insight) */}
      <div className="space-y-4">
        <Link
          href="/"
          onClick={() => playClickSound()}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground transition hover:bg-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          File another complaint
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/60 pb-6">
          <div className="space-y-1.5">
            <h1 className="chromatic-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {amount
                ? `Claiming ${amount} from ${brand}`
                : `Complaint against ${brand}`}
            </h1>
            <p className="text-sm text-muted-foreground">
              Valid consumer dispute • You are legally protected under Indian
              consumer law
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-500">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Protected Case
          </span>
        </div>
      </div>

      {/* 2-Column Command Center */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left Column (7 cols): Context & Law */}
        <div className="space-y-5 lg:col-span-7">
          {data.extracted?.issue && (
            <div className="rounded-2xl border border-border bg-card p-6 space-y-2">
              <p className="font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                What we understood
              </p>
              <p className="text-sm leading-relaxed text-foreground">
                &ldquo;{data.extracted.issue}&rdquo;
              </p>
            </div>
          )}

          {data.legal_playbook && (
            <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
              <div className="flex items-center gap-2 font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                <Scale className="h-3.5 w-3.5" />
                <span>The law that protects you</span>
              </div>

              <h2 className="text-base font-bold text-foreground">
                {data.legal_playbook.clauseTitle}
              </h2>

              <p className="text-sm leading-relaxed text-muted-foreground">
                {data.legal_playbook.verifiedClauseText}
              </p>

              <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary/50 px-3.5 py-2.5 text-xs text-foreground">
                <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span>
                  They must reply within{" "}
                  <strong>{data.legal_playbook.ackSlaHours} hours</strong> and
                  resolve within{" "}
                  <strong>{data.legal_playbook.resolutionSlaDays} days</strong>.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Column (5 cols, Sticky): Action Panel */}
        <aside className="rounded-2xl border border-border bg-card p-6 space-y-4 lg:sticky lg:top-24 lg:col-span-5">
          <div className="flex items-center gap-2 font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            <Mail className="h-3.5 w-3.5" />
            <span>Who to email next</span>
          </div>

          {contacts.length > 0 ? (
            <div className="space-y-3">
              {contacts.map((c) => (
                <div
                  key={c.role}
                  className="flex flex-col items-start justify-between gap-2.5 rounded-xl border border-border bg-background/70 px-3.5 py-3 sm:flex-row sm:items-center sm:gap-3"
                >
                  <div className="min-w-0 w-full sm:w-auto">
                    <p className="text-[11px] text-muted-foreground">
                      {c.role}
                    </p>
                    <p className="break-all font-mono text-xs font-medium text-foreground sm:truncate">
                      {c.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyEmail(c.email)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-secondary px-2.5 py-1.5 font-mono text-[11px] font-medium text-foreground transition hover:bg-accent"
                  >
                    {copiedEmail === c.email ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-500" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
              <p className="text-xs font-semibold text-amber-300">
                Direct brand email not in directory — File via National Consumer Helpline
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Use your copy-ready NCH Packet below to file directly on the Government of India portal or call <strong>1915</strong>.
              </p>
              <a
                href="https://consumerhelpline.gov.in"
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded-lg bg-amber-500/20 border border-amber-400/40 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/30 transition"
              >
                Open consumerhelpline.gov.in →
              </a>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
