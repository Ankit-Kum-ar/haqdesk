export type GateStatus = "GREEN" | "YELLOW" | "RED";

export interface ExtractedFacts {
  raw_text: string;
  primary_brand: string | null;
  booking_platform?: string | null;
  amount_inr: number | null;
  issue: string | null;
  order_id: string | null;
  detected_language: string;
}

export interface LegalPlaybook {
  lawCode: string;
  sectorName: string;
  clauseTitle: string;
  verifiedClauseText: string;
  ackSlaHours: number;
  resolutionSlaDays: number;
}

export interface NodalOfficer {
  brand_name: string;
  official_domain: string;
  grievance_email: string;
  nodal_email: string | null;
  appellate_email: string | null;
  is_verified_db: boolean;
}

export interface CaseAnalysisResult {
  gate: GateStatus;
  public_slug?: string;
  law_code?: string;
  law_confidence?: number;
  message?: string;
  redirect_url?: string;
  suggested_brands?: string[];
  extracted?: ExtractedFacts;
  legal_playbook?: LegalPlaybook | null;
  nodal_officer?: NodalOfficer | null;
  draft_subject?: string;
  draft_body?: string;
  nch_packet_json?: {
    company: string;
    sector: string;
    amount_inr: number | null;
    order_id: string | null;
    grievance_summary: string;
    law_cited: string;
  };
  spoken_summary?: string;
  audio_base64?: string | null;
  sla_trigger_at?: string | null;
}
