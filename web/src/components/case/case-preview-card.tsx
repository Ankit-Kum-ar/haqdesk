"use client";

import React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
} from "lucide-react";
import { LegalClauseBox } from "@/components/case/legal-clause-box";
import { NodalContactsBox } from "@/components/case/nodal-contacts-box";
import { playClickSound } from "@/lib/sound";
import type { CaseAnalysisResult } from "@/types/case";

interface CasePreviewCardProps {
  result: CaseAnalysisResult;
  onSelectBrand?: (brand: string) => void;
}

export function CasePreviewCard({
  result,
  onSelectBrand,
}: CasePreviewCardProps) {
  if (result.gate === "RED") {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-5 space-y-3">
        <div className="flex items-center gap-3">
          <XCircle className="h-5 w-5 shrink-0 text-destructive" />
          <div>
            <span className="font-mono text-[11px] font-semibold tracking-wider text-destructive uppercase">
              Gate: RED • Out of Scope
            </span>
            <h3 className="text-base font-semibold text-foreground">
              Not a Company Consumer Dispute
            </h3>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {result.message}
        </p>
        {result.redirect_url && (
          <a
            href={result.redirect_url}
            target="_blank"
            rel="noreferrer"
            className="inline-block rounded-md border border-destructive/40 bg-destructive/15 px-3 py-1.5 font-mono text-xs font-medium text-foreground transition hover:bg-destructive/25"
          >
            Open National Cybercrime Portal (1930) →
          </a>
        )}
      </div>
    );
  }

  if (result.gate === "YELLOW") {
    return (
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 space-y-4">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />
          <div>
            <span className="font-mono text-[11px] font-semibold tracking-wider text-amber-500 uppercase">
              Gate: YELLOW • Quick Fix
            </span>
            <h3 className="text-base font-semibold text-foreground">
              {result.message}
            </h3>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            result.suggested_brands ?? ["IndiGo", "Amazon", "Flipkart", "LG"]
          ).map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => {
                playClickSound();
                onSelectBrand?.(brand);
              }}
              className="cursor-pointer rounded-md border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 font-mono text-xs font-medium text-foreground transition hover:bg-amber-500/25 active:scale-95"
            >
              {brand}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4 transition-colors duration-300">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dotted border-border pb-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
          <div>
            <span className="font-mono text-[11px] font-semibold tracking-wider text-emerald-500 uppercase">
              Gate: GREEN{" "}
              {result.public_slug ? `• ${result.public_slug}` : ""}
            </span>
            <h3 className="text-lg font-bold text-foreground">
              {result.nodal_officer?.brand_name ??
                result.extracted?.primary_brand ??
                "Detected Brand"}
              {result.extracted?.amount_inr
                ? ` • ₹${result.extracted.amount_inr.toLocaleString("en-IN")}`
                : ""}
            </h3>
          </div>
        </div>

        {result.nodal_officer?.is_verified_db && (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-500">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Official DB
          </span>
        )}
      </div>

      {result.legal_playbook && (
        <LegalClauseBox playbook={result.legal_playbook} />
      )}

      {result.nodal_officer ? (
        <NodalContactsBox officer={result.nodal_officer} />
      ) : (
        <p className="font-mono text-xs text-amber-500">
          Brand not in Day-1 top-10 DB yet (Sarvam Cowork live web lookup will
          be wired on Day 2).
        </p>
      )}
    </div>
  );
}
