"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft, Send } from "lucide-react";
import { HaqdeskHeader } from "@/components/layout/haqdesk-header";
import { SectorsFooter } from "@/components/layout/sectors-footer";
import { CasePreviewCard } from "@/components/case/case-preview-card";
import { analyzeComplaintText } from "@/lib/api";
import type { CaseAnalysisResult } from "@/types/case";

const emptySubscribe = () => () => {};

export default function QuickFixPage() {
  const router = useRouter();
  const [customBrand, setCustomBrand] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  let pending: { result: CaseAnalysisResult; lastText: string } | null = null;
  if (mounted) {
    try {
      const raw = sessionStorage.getItem("haqdesk_pending_gate");
      if (raw) {
        pending = JSON.parse(raw);
      }
    } catch {
      pending = null;
    }
  }

  async function handleSelectBrand(brand: string) {
    const trimmed = brand.trim();
    const issueText = pending?.result.extracted?.issue || pending?.lastText;
    if (!trimmed || !issueText || !pending) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await analyzeComplaintText(issueText, trimmed);
      if (res.gate === "GREEN" && res.public_slug) {
        sessionStorage.setItem(`haqdesk_case_${res.public_slug}`, JSON.stringify(res));
        sessionStorage.removeItem("haqdesk_pending_gate");
        router.push(`/case/${res.public_slug}`);
      } else {
        sessionStorage.setItem(
          "haqdesk_pending_gate",
          JSON.stringify({ result: res, lastText: pending.lastText })
        );
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resolve brand");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-background text-foreground transition-colors duration-300">
      <HaqdeskHeader />
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-20 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Studio
        </Link>

        {!mounted ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center font-mono text-xs text-muted-foreground">
            Loading...
          </div>
        ) : !pending ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-4">
            <h1 className="text-lg font-bold">No pending complaint found</h1>
            <Link
              href="/"
              className="inline-block rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
            >
              Go to Studio
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {isLoading && (
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs font-medium text-primary">
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating your legal escalation & voice summary...
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 font-mono text-xs text-destructive">
                {error}
              </div>
            )}

            <CasePreviewCard
              result={pending.result}
              onSelectBrand={(brand) => handleSelectBrand(brand)}
            />

            {pending.result.gate === "YELLOW" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSelectBrand(customBrand);
                }}
                className="rounded-2xl border border-border bg-card p-4 flex flex-col sm:flex-row gap-3"
              >
                <input
                  type="text"
                  value={customBrand}
                  onChange={(e) => setCustomBrand(e.target.value)}
                  placeholder="Other brand not listed? Type company name..."
                  className="flex-1 rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  type="submit"
                  disabled={isLoading || !customBrand.trim()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  Continue
                </button>
              </form>
            )}
          </div>
        )}
      </main>
      <SectorsFooter />
    </div>
  );
}
