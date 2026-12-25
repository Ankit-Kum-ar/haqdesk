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

export interface IAiProvider {
  extractFactsFromAudio(fileBuffer: Buffer, mimeType: string): Promise<ExtractedFacts>;
  extractFactsFromText(text: string): Promise<ExtractedFacts>;
  classifyLawAndGate(facts: ExtractedFacts): Promise<PrismDecision>;
}

export const AI_PROVIDER_TOKEN = 'AI_PROVIDER_TOKEN';
