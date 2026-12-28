import type { CaseAnalysisResult } from "@/types/case";

export interface DocumentFacts {
  primary_brand?: string | null;
  amount_inr?: number | null;
  order_id?: string | null;
}

export async function analyzeComplaintText(
  text: string,
  brandOverride?: string,
  languageHint?: string,
  docFacts?: DocumentFacts | null
): Promise<CaseAnalysisResult> {
  const effectiveBrand = brandOverride || docFacts?.primary_brand || undefined;
  const res = await fetch("/api/cases/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      ...(effectiveBrand ? { brand_override: effectiveBrand } : {}),
      ...(docFacts?.order_id ? { order_id: docFacts.order_id } : {}),
      ...(docFacts?.amount_inr ? { amount_inr: docFacts.amount_inr } : {}),
      ...(languageHint ? { language_hint: languageHint } : {}),
    }),
  });

  if (!res.ok) {
    throw new Error(`API error (${res.status})`);
  }

  return res.json();
}

export async function analyzeComplaintAudio(
  blob: Blob,
  mimeType: string,
  languageHint?: string,
  docFacts?: DocumentFacts | null
): Promise<CaseAnalysisResult> {
  const ext = mimeType.includes("mp4") ? "mp4" : "webm";
  const formData = new FormData();
  formData.append("audio", blob, `rant.${ext}`);
  if (languageHint) {
    formData.append("language_hint", languageHint);
  }
  if (docFacts?.primary_brand) {
    formData.append("brand_override", docFacts.primary_brand);
  }
  if (docFacts?.order_id) {
    formData.append("order_id", docFacts.order_id);
  }
  if (docFacts?.amount_inr) {
    formData.append("amount_inr", String(docFacts.amount_inr));
  }

  const res = await fetch("/api/cases/analyze", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`API error (${res.status})`);
  }

  return res.json();
}

export async function extractDocumentFacts(
  file: File
): Promise<{ primary_brand?: string | null; amount_inr?: number | null; order_id?: string | null }> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/cases/extract-document", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`Document extraction error (${res.status})`);
  }

  return res.json();
}

export async function markCaseSent(
  slug: string,
  email: string
): Promise<{ status: string; public_slug: string; trigger_at: string; already_scheduled: boolean }> {
  const res = await fetch(`/api/cases/${encodeURIComponent(slug)}/mark-sent`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    throw new Error(`Failed to schedule 48h SLA timer (${res.status})`);
  }

  return res.json();
}
