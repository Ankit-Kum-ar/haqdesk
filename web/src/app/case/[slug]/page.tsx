"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CaseFlowTimeline } from "@/components/case/case-flow-timeline";
import { CaseActionBar } from "@/components/case/case-action-bar";
import { HaqdeskHeader } from "@/components/layout/haqdesk-header";
import { SectorsFooter } from "@/components/layout/sectors-footer";
import type { CaseAnalysisResult } from "@/types/case";

function CaseFlowContent() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const [caseData, setCaseData] = useState<CaseAnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    try {
      const raw = sessionStorage.getItem(`haqdesk_case_${slug}`);
      if (raw) {
        setCaseData(JSON.parse(raw) as CaseAnalysisResult);
        setLoading(false);
        return;
      }
    } catch {
      // Fallback to Postgres fetch
    }

    fetch(`/api/cases/${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CaseAnalysisResult | null) => {
        if (data) {
          setCaseData(data);
          try {
            sessionStorage.setItem(`haqdesk_case_${slug}`, JSON.stringify(data));
          } catch {
            // Ignore storage quota errors
          }
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center font-mono text-xs text-muted-foreground">
        Loading your case...
      </div>
    );
  }

  if (caseData) {
    return (
      <>
        <CaseFlowTimeline data={caseData} />
        <CaseActionBar data={caseData} />
      </>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-4">
      <h1 className="text-lg font-bold text-foreground">
        Case session not found
      </h1>
      <p className="text-sm text-muted-foreground">
        Please start a new complaint from the home studio.
      </p>
      <Link
        href="/"
        className="inline-block rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
      >
        Go to Studio
      </Link>
    </div>
  );
}

export default function CasePage() {
  return (
    <div className="min-h-screen w-full bg-background text-foreground transition-colors duration-300">
      <HaqdeskHeader />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <Suspense
          fallback={
            <div className="rounded-2xl border border-border bg-card p-8 text-center font-mono text-xs text-muted-foreground">
              Loading your case...
            </div>
          }
        >
          <CaseFlowContent />
        </Suspense>
      </main>
      <SectorsFooter />
    </div>
  );
}
