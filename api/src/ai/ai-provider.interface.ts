export type LawCode =
  | 'DGCA_CAR'
  | 'ECOMMERCE_RULES_2020'
  | 'CPA_2019_WARRANTY'
  | 'TRAI_TELECOM'
  | 'RBI_OMBUDSMAN'
  | 'OUT_OF_SCOPE_NON_CONSUMER';

export interface ExtractedFacts {
  raw_text: string;
  primary_brand: string | null;
  booking_platform: string | null;
  amount_inr: number | null;
  issue: string | null;
  order_id: string | null;
  detected_language: string;
}

export type EscalationStage =
  | 'PREMATURE_WAIT'
  | 'LEVEL_1_GRIEVANCE'
  | 'LEVEL_2_APPELLATE_NCH';

export interface PrismDecision {
  is_valid_grievance: boolean;
  valid_probability: number;
  law_code: LawCode;
  law_confidence: number;
  escalation_stage: EscalationStage;
}

export interface LegalDraftInput {
  facts: ExtractedFacts;
  lawCode: LawCode;
  clauseTitle: string;
  verifiedClauseText: string;
  brandName: string;
  escalationStage: EscalationStage;
}

export interface LegalDraftResult {
  draft_subject: string;
  draft_body: string;
  nch_packet_json: {
    company: string;
    sector: string;
    amount_inr: number | null;
    order_id: string | null;
    grievance_summary: string;
    law_cited: string;
  };
  spoken_summary: string;
}

export interface UnlistedBrandResult {
  official_domain: string;
  grievance_email: string;
  nodal_email: string | null;
}

export interface IAiProvider {
  extractFactsFromAudio(fileBuffer: Buffer, mimeType: string, languageHint?: string): Promise<ExtractedFacts>;
  extractFactsFromText(text: string, languageHint?: string): Promise<ExtractedFacts>;
  classifyLawAndGate(facts: ExtractedFacts): Promise<PrismDecision>;
  generateLegalDraft(input: LegalDraftInput): Promise<LegalDraftResult>;
  synthesizeVoiceSummary(text: string, languageCode: string): Promise<string | null>;
  lookupUnlistedBrandEmail(brandName: string, lawCode: LawCode): Promise<UnlistedBrandResult | null>;
  translateSummary(text: string, targetLang: string): Promise<string>;
  extractDocumentFacts(
    fileBuffer: Buffer,
    mimeType: string,
    filename: string,
  ): Promise<Partial<ExtractedFacts>>;
}

export const AI_PROVIDER_TOKEN = 'AI_PROVIDER_TOKEN';
