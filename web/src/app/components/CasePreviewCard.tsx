'use client';

import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Mail, Scale, ShieldCheck } from 'lucide-react';

export interface CaseAnalysisResult {
  gate: 'GREEN' | 'YELLOW' | 'RED';
  cached?: boolean;
  public_slug?: string;
  law_code?: string;
  law_confidence?: number;
  escalation_stage?: 'PREMATURE_WAIT' | 'LEVEL_1_GRIEVANCE' | 'LEVEL_2_APPELLATE_NCH';
  message?: string;
  redirect_url?: string;
  suggested_brands?: string[];
  extracted?: {
    raw_text: string;
    primary_brand: string | null;
    amount_inr: number | null;
    issue: string | null;
    order_id: string | null;
    detected_language: string;
  };
  legal_playbook?: {
    lawCode: string;
    sectorName: string;
    clauseTitle: string;
    verifiedClauseText: string;
    ackSlaHours: number;
    resolutionSlaDays: number;
  } | null;
  nodal_officer?: {
    brand_name: string;
    official_domain: string;
    grievance_email: string;
    nodal_email: string | null;
    appellate_email: string | null;
    is_verified_db: boolean;
  } | null;
}

interface CasePreviewCardProps {
  result: CaseAnalysisResult;
  onSelectBrand?: (brand: string) => void;
}

export function CasePreviewCard({ result, onSelectBrand }: CasePreviewCardProps) {
  if (result.gate === 'RED') {
    return (
      <div className="rounded-2xl border border-red-500/40 bg-red-950/30 p-6 text-red-100">
        <div className="flex items-center gap-3 mb-3">
          <XCircle className="h-6 w-6 text-red-400 shrink-0" />
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-red-400">
              Gate: RED • Out of Scope
            </span>
            <h3 className="text-lg font-semibold">Not a Company Consumer Dispute</h3>
          </div>
        </div>
        <p className="text-sm text-red-200/90 leading-relaxed">{result.message}</p>
        {result.redirect_url && (
          <a
            href={result.redirect_url}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-block rounded-lg bg-red-500/20 border border-red-400/40 px-4 py-2 text-xs font-medium text-red-200 hover:bg-red-500/30 transition"
          >
            Open National Cybercrime Portal (1930) →
          </a>
        )}
      </div>
    );
  }

  if (result.gate === 'YELLOW') {
    return (
      <div className="rounded-2xl border border-amber-500/40 bg-amber-950/30 p-6 text-amber-100">
        <div className="flex items-center gap-3 mb-3">
          <AlertTriangle className="h-6 w-6 text-amber-400 shrink-0" />
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Gate: YELLOW • Quick Fix
            </span>
            <h3 className="text-lg font-semibold">{result.message}</h3>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          {(result.suggested_brands ?? ['IndiGo', 'Amazon', 'Flipkart', 'LG']).map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => onSelectBrand?.(brand)}
              className="rounded-full border border-amber-400/40 bg-amber-500/15 px-4 py-1.5 text-sm font-medium text-amber-200 hover:bg-amber-500/30 transition cursor-pointer"
            >
              {brand}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-emerald-500/30 bg-zinc-900/90 p-6 text-zinc-100 space-y-5 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Gate: GREEN • Case Ready {result.public_slug ? `(${result.public_slug})` : ''}
            </span>
            <h3 className="text-xl font-bold text-white">
              {result.nodal_officer?.brand_name ?? result.extracted?.primary_brand ?? 'Detected Brand'}
              {result.extracted?.amount_inr ? ` • ₹${result.extracted.amount_inr.toLocaleString('en-IN')}` : ''}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {result.cached && (
            <span className="rounded-full bg-sky-500/15 border border-sky-500/40 px-2.5 py-1 text-xs font-medium text-sky-300">
              Cached (₹0)
            </span>
          )}
          {result.escalation_stage && (
            <span className="rounded-full bg-violet-500/15 border border-violet-500/40 px-2.5 py-1 text-xs font-medium text-violet-300">
              {result.escalation_stage.replace(/_/g, ' ')}
            </span>
          )}
          {result.nodal_officer?.is_verified_db && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-3 py-1 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Official DB
            </span>
          )}
        </div>
      </div>

      {result.legal_playbook && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
            <Scale className="h-4 w-4" />
            <span>
              {result.legal_playbook.lawCode} • {result.legal_playbook.sectorName}
            </span>
          </div>
          <p className="text-sm font-semibold text-zinc-100">{result.legal_playbook.clauseTitle}</p>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {result.legal_playbook.verifiedClauseText}
          </p>
          <div className="flex gap-4 pt-1 text-xs text-zinc-400">
            <span>Ack SLA: {result.legal_playbook.ackSlaHours}h</span>
            <span>Resolution SLA: {result.legal_playbook.resolutionSlaDays} days</span>
          </div>
        </div>
      )}

      {result.nodal_officer ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-400">
            <Mail className="h-4 w-4" />
            <span>Official Escalation Contacts</span>
          </div>
          <div className="grid gap-1.5 text-sm">
            <div>
              <span className="text-zinc-400">Grievance Officer: </span>
              <span className="font-mono text-zinc-100">{result.nodal_officer.grievance_email}</span>
            </div>
            {result.nodal_officer.nodal_email && (
              <div>
                <span className="text-zinc-400">Nodal Officer: </span>
                <span className="font-mono text-emerald-300">{result.nodal_officer.nodal_email}</span>
              </div>
            )}
            {result.nodal_officer.appellate_email && (
              <div>
                <span className="text-zinc-400">Appellate Authority: </span>
                <span className="font-mono text-zinc-200">{result.nodal_officer.appellate_email}</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <p className="text-xs text-amber-300">
          Brand not in Day-1 top-10 DB yet (Sarvam Cowork live web lookup will be wired on Day 2).
        </p>
      )}
    </div>
  );
}
