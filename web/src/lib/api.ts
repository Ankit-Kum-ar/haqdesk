import type { CaseAnalysisResult } from "@/types/case";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export async function analyzeComplaintText(
  text: string,
  brandOverride?: string
): Promise<CaseAnalysisResult> {
  const res = await fetch(`${API_BASE}/api/cases/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      ...(brandOverride ? { brand_override: brandOverride } : {}),
    }),
  });

  if (!res.ok) {
    throw new Error(`API error (${res.status})`);
  }

  return res.json();
}

export async function analyzeComplaintAudio(
  blob: Blob,
  mimeType: string
): Promise<CaseAnalysisResult> {
  const ext = mimeType.includes("mp4") ? "mp4" : "webm";
  const formData = new FormData();
  formData.append("audio", blob, `rant.${ext}`);

  const res = await fetch(`${API_BASE}/api/cases/analyze`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`API error (${res.status})`);
  }

  return res.json();
}
