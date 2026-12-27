import { Injectable } from '@nestjs/common';
import {
  ExtractedFacts,
  IAiProvider,
  LegalDraftInput,
  LegalDraftResult,
  PrismDecision,
  UnlistedBrandResult,
} from './ai-provider.interface';

@Injectable()
export class FallbackProvider implements IAiProvider {
  async extractFactsFromAudio(_fileBuffer: Buffer, _mimeType: string, _languageHint?: string): Promise<ExtractedFacts> {
    throw new Error('Fallback audio extraction (Groq Whisper) will be wired on Day 3.');
  }

  async extractFactsFromText(text: string, languageHint?: string): Promise<ExtractedFacts> {
    return {
      raw_text: text,
      primary_brand: null,
      booking_platform: null,
      amount_inr: null,
      issue: text.trim() || null,
      order_id: null,
      detected_language: languageHint || 'hi-IN',
    };
  }

  async classifyLawAndGate(_facts: ExtractedFacts): Promise<PrismDecision> {
    return {
      is_valid_grievance: true,
      valid_probability: 1,
      law_code: 'ECOMMERCE_RULES_2020',
      law_confidence: 1,
      escalation_stage: 'LEVEL_1_GRIEVANCE',
    };
  }

  async generateLegalDraft(input: LegalDraftInput): Promise<LegalDraftResult> {
    const orderPlaceholder = input.facts.order_id || '[ENTER ORDER ID]';
    const amountStr = input.facts.amount_inr ? `INR ${input.facts.amount_inr}` : '[ENTER AMOUNT]';
    return {
      draft_subject: `Formal Grievance: ${input.brandName} — ${input.lawCode} (${orderPlaceholder})`,
      draft_body: `Dear Grievance / Nodal Officer,\n\nI am writing regarding Order/Ref ${orderPlaceholder} (${amountStr}) with ${input.brandName}.\n\nIssue: ${input.facts.issue ?? input.facts.raw_text}\n\nUnder ${input.clauseTitle}, ${input.verifiedClauseText}\n\nPlease resolve this within 48 hours or I will escalate to the National Consumer Helpline (NCH).\n\nRegards,\n[YOUR NAME]`.slice(0, 1000),
      nch_packet_json: {
        company: input.brandName,
        sector: input.lawCode,
        amount_inr: input.facts.amount_inr,
        order_id: input.facts.order_id,
        grievance_summary: input.facts.issue ?? input.facts.raw_text,
        law_cited: input.clauseTitle,
      },
      spoken_summary: `Your ${input.brandName} complaint is ready under ${input.lawCode}. You can send the email now.`,
    };
  }

  async synthesizeVoiceSummary(_text: string, _languageCode: string): Promise<string | null> {
    return null;
  }

  async lookupUnlistedBrandEmail(_brandName: string, _lawCode: string): Promise<UnlistedBrandResult | null> {
    return null;
  }

  async translateSummary(text: string, _targetLang: string): Promise<string> {
    return text;
  }

  async extractDocumentFacts(
    _fileBuffer: Buffer,
    _mimeType: string,
    _filename: string,
  ): Promise<Partial<ExtractedFacts>> {
    return {};
  }
}
