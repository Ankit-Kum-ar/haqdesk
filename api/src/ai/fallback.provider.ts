import { Injectable } from '@nestjs/common';
import { ExtractedFacts, IAiProvider, PrismDecision } from './ai-provider.interface';

@Injectable()
export class FallbackProvider implements IAiProvider {
  async extractFactsFromAudio(_fileBuffer: Buffer, _mimeType: string): Promise<ExtractedFacts> {
    throw new Error('Fallback audio extraction (Groq Whisper) will be wired on Day 2.');
  }

  async extractFactsFromText(text: string): Promise<ExtractedFacts> {
    return {
      raw_text: text,
      primary_brand: null,
      booking_platform: null,
      amount_inr: null,
      issue: text.trim() || null,
      order_id: null,
      detected_language: 'hi-IN',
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
}
