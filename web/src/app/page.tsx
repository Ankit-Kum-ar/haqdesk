"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CasePreviewCard } from "@/components/case/case-preview-card";
import { VoiceRantInput } from "@/components/case/voice-rant-input";
import { HaqdeskHeader } from "@/components/layout/haqdesk-header";
import { SectorsFooter } from "@/components/layout/sectors-footer";
import { LawsGrid } from "@/components/sections/laws-grid";
import { PipelineBento } from "@/components/sections/pipeline-bento";
import { analyzeComplaintAudio, analyzeComplaintText, type DocumentFacts } from "@/lib/api";
import type { CaseAnalysisResult } from "@/types/case";

const METRICS = [
  { value: "₹7.14 Cr", label: "NCH refunds (2 mos)" },
  { value: "44ms", label: "Prism law gate" },
  { value: "48h", label: "Mandatory ack SLA" },
];

export default function HomePage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CaseAnalysisResult | null>(null);
  const [lastText, setLastText] = useState<string>("");

  async function handleAnalyzeText(
    text: string,
    brandOverride?: string,
    docFacts?: DocumentFacts | null
  ) {
    setIsLoading(true);
    setError(null);
    setLastText(text);
    try {
      const data = await analyzeComplaintText(text, brandOverride, undefined, docFacts);
      if (data.gate === "GREEN" && data.public_slug) {
        sessionStorage.setItem(
          `haqdesk_case_${data.public_slug}`,
          JSON.stringify(data)
        );
        router.push(`/case/${data.public_slug}`);
        return;
      }
      sessionStorage.setItem(
        "haqdesk_pending_gate",
        JSON.stringify({ result: data, lastText: text })
      );
      router.push("/quick-fix");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to analyze complaint"
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleAnalyzeAudio(
    blob: Blob,
    mimeType: string,
    docFacts?: DocumentFacts | null
  ) {
    setIsLoading(true);
    setError(null);
    try {
      const data = await analyzeComplaintAudio(blob, mimeType, undefined, docFacts);
      if (data.gate === "GREEN" && data.public_slug) {
        sessionStorage.setItem(
          `haqdesk_case_${data.public_slug}`,
          JSON.stringify(data)
        );
        router.push(`/case/${data.public_slug}`);
        return;
      }
      const resolvedText = data.extracted?.raw_text || lastText || "";
      sessionStorage.setItem(
        "haqdesk_pending_gate",
        JSON.stringify({ result: data, lastText: resolvedText })
      );
      router.push("/quick-fix");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Failed to process audio (${mimeType})`
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-background text-foreground transition-colors duration-300">
      <HaqdeskHeader />

      <main>
        <section
          id="studio"
          className="relative overflow-hidden border-b border-border/60"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-zinc-400/10 blur-3xl dark:bg-white/[0.06]"
          />

          {result && (result.gate === "YELLOW" || result.gate === "RED") ? (
            <div className="relative mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20 space-y-6">
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground cursor-pointer"
              >
                ← Try Another Complaint
              </button>
              <CasePreviewCard
                result={result}
                onSelectBrand={(brand: string) => {
                  if (lastText) {
                    handleAnalyzeText(lastText, brand);
                  }
                }}
              />
            </div>
          ) : (
            <>
              <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-24">
                <div className="space-y-5 sm:space-y-6 lg:col-span-6">
                  <h1 className="chromatic-heading text-3xl font-bold tracking-tight text-foreground sm:text-5xl lg:leading-[1.1]">
                    Recover stuck refunds without the life-admin.
                  </h1>
                  <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-lg">
                    Turn a 30-second Hinglish or regional voice rant into a legally
                    cited Nodal Officer escalation. Zero bank logins.
                  </p>

                  <div className="grid grid-cols-3 gap-2 sm:gap-4 border-t border-border/60 pt-5 sm:pt-6">
                    {METRICS.map((m) => (
                      <div key={m.label}>
                        <p className="font-mono text-base font-bold text-foreground sm:text-xl">
                          {m.value}
                        </p>
                        <p className="text-[11px] sm:text-xs text-muted-foreground">{m.label}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <VoiceRantInput
                    isLoading={isLoading}
                    onSubmitText={(text, docFacts) => handleAnalyzeText(text, undefined, docFacts)}
                    onSubmitAudio={(blob, mime, docFacts) => handleAnalyzeAudio(blob, mime, docFacts)}
                    onError={setError}
                  />
                </div>
              </div>

              {error && (
                <div className="mx-auto max-w-6xl px-6 pb-14">
                  <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 font-mono text-xs text-destructive">
                    {error}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <PipelineBento />
        <LawsGrid />
      </main>

      <SectorsFooter />
    </div>
  );
}
