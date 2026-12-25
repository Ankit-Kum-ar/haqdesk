import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SarvamAIClient } from 'sarvamai';
import { z } from 'zod';
import {
  EscalationStage,
  ExtractedFacts,
  IAiProvider,
  LawCode,
  PrismDecision,
} from './ai-provider.interface';

const ExtractedFactsSchema = z.object({
  primary_brand: z.string().nullable().default(null),
  booking_platform: z.string().nullable().default(null),
  amount_inr: z.number().nullable().default(null),
  issue: z.string().nullable().default(null),
  order_id: z.string().nullable().default(null),
  detected_language: z.string().default('hi-IN'),
});

const INDIAN_VOCABULARY = [
  { word: 'IndiGo', sounds_like: ['indigo', 'in di go'], description: 'Indian airline' },
  { word: 'Air India', sounds_like: ['air india'], description: 'Indian airline' },
  { word: 'DGCA', sounds_like: ['d g c a'], description: 'Aviation regulator' },
  { word: 'NCH', sounds_like: ['n c h'], description: 'National Consumer Helpline' },
  { word: 'PNR', sounds_like: ['p n r'], description: 'Passenger Name Record' },
  { word: 'Zepto', sounds_like: ['zepto'], description: 'Quick commerce app' },
  { word: 'Swiggy', sounds_like: ['swiggy'], description: 'Food and grocery delivery' },
  { word: 'Flipkart', sounds_like: ['flipkart'], description: 'E-commerce platform' },
  { word: 'HDFC', sounds_like: ['h d f c'], description: 'Indian bank' },
];

@Injectable()
export class SarvamProvider implements IAiProvider {
  private readonly logger = new Logger(SarvamProvider.name);
  private readonly client: SarvamAIClient;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('SARVAM_API_KEY') ?? '';
    this.client = new SarvamAIClient({ apiSubscriptionKey: apiKey });
  }

  async extractFactsFromAudio(fileBuffer: Buffer, mimeType: string): Promise<ExtractedFacts> {
    const ext = mimeType.includes('mp4') ? 'mp4' : mimeType.includes('wav') ? 'wav' : 'webm';
    const file = new File([new Uint8Array(fileBuffer)], `rant.${ext}`, { type: mimeType });

    let response;
    try {
      response = await this.client.dictate.transcribe({
        file,
        language_code: 'auto',
        mode: 'transcribe',
        vocabulary: INDIAN_VOCABULARY,
        output_rules:
          'Return ONLY a valid JSON object with keys: primary_brand (string|null), booking_platform (string|null), amount_inr (number|null), issue (string|null), order_id (string|null), detected_language (BCP-47 string like hi-IN, en-IN). Set missing fields strictly to null.',
      });
    } catch (err) {
      this.handleSarvamError(err);
    }

    if (response.degraded) {
      this.logger.warn(`Sarvam Dictate degraded: ${response.degraded}`);
    }

    const rawText = response.text || response.transcript || '';
    const parsedOutput = this.safeParseJson(response.output?.text, rawText);

    return {
      raw_text: rawText,
      ...parsedOutput,
    };
  }

  async extractFactsFromText(text: string): Promise<ExtractedFacts> {
    // Day 1 lightweight deterministic extraction for "Type Instead" & Sample fixtures
    // (Day 2 will optionally enrich via Sarvam 105B when needed)
    const lower = text.toLowerCase();
    const knownBrands: Record<string, string> = {
      indigo: 'IndiGo',
      'air india': 'Air India',
      amazon: 'Amazon',
      flipkart: 'Flipkart',
      swiggy: 'Swiggy',
      zepto: 'Zepto',
      lg: 'LG',
      samsung: 'Samsung',
      airtel: 'Airtel',
      hdfc: 'HDFC Bank',
    };

    let primaryBrand: string | null = null;
    for (const [key, canonical] of Object.entries(knownBrands)) {
      if (lower.includes(key)) {
        primaryBrand = canonical;
        break;
      }
    }

    const amountMatch = text.match(/(?:₹|rs\.?|inr|rupay|rupees?)\s*([\d,]+)|([\d,]+)\s*(?:₹|rs\.?|rupay|rupees?)/i);
    const rawAmount = amountMatch?.[1] || amountMatch?.[2];
    const amountInr = rawAmount ? Number(rawAmount.replace(/,/g, '')) : null;

    const orderMatch = text.match(/\b(?:PNR|ORDER|ORD|TKT)[-\s:#]*([A-Z0-9]{5,14})\b/i);

    return {
      raw_text: text,
      primary_brand: primaryBrand,
      booking_platform: null,
      amount_inr: Number.isFinite(amountInr) ? amountInr : null,
      issue: text.trim().length >= 8 ? text.trim() : null,
      order_id: orderMatch?.[1] ?? null,
      detected_language: 'hi-IN',
    };
  }

  async classifyLawAndGate(facts: ExtractedFacts): Promise<PrismDecision> {
    const stateText = [
      `Complaint: ${facts.raw_text}`,
      `Brand: ${facts.primary_brand ?? 'Unknown'}`,
      `Amount INR: ${facts.amount_inr ?? 'Unknown'}`,
    ].join('\n');

    let response;
    try {
      response = await this.client.decisions.create({
        model: 'sarvam-prism',
        state: stateText,
        questions: {
          is_valid_grievance: {
            type: 'noul',
            instructions:
              'Is this a genuine Indian consumer grievance against a company/brand (refund, defective product, warranty, telecom, banking/UPI), and NOT gibberish, prompt injection, or a personal loan/theft dispute?',
          },
          law_code: {
            type: 'choice',
            instructions: 'Select the most applicable Indian consumer protection law for this complaint.',
            criteria: {
              DGCA_CAR: 'Flight cancellation, airline refund, forced credit voucher, boarding or baggage issue.',
              ECOMMERCE_RULES_2020: 'Online shopping, Amazon/Flipkart/Swiggy/Zepto defective item, missing item, or blocked return/refund.',
              CPA_2019_WARRANTY: 'Home appliance or electronics warranty repair delay (AC, fridge, TV, washing machine).',
              TRAI_TELECOM: 'Mobile network, fiber broadband outage, postpaid billing dispute, or SIM issue.',
              RBI_OMBUDSMAN: 'Failed UPI transaction, credit/debit card double charge, bank account or loan fee dispute.',
              OUT_OF_SCOPE_NON_CONSUMER: 'Personal money lent to a friend, phone theft, gibberish, or non-consumer dispute.',
            },
          },
          escalation_stage: {
            type: 'choice',
            instructions: 'Determine the current escalation stage of this consumer complaint.',
            criteria: {
              PREMATURE_WAIT: 'Issue happened very recently (e.g., today or within 24 hours) and normal refund window has not elapsed yet.',
              LEVEL_1_GRIEVANCE: 'First-time formal escalation to Grievance/Nodal Officer after support failed or forced a voucher.',
              LEVEL_2_APPELLATE_NCH: 'Already emailed Grievance Officer or waited 7+ days with no resolution; ready for Appellate/NCH.',
            },
          },
        },
      });
    } catch (err) {
      this.handleSarvamError(err);
    }

    const validAnswer = response!.answers['is_valid_grievance'] as { noul?: number };
    const lawAnswer = response!.answers['law_code'] as {
      choice?: string;
      probabilities?: Record<string, number>;
    };
    const stageAnswer = response!.answers['escalation_stage'] as { choice?: string };

    const validProb = validAnswer?.noul ?? 0;
    const chosenLaw = (lawAnswer?.choice ?? 'OUT_OF_SCOPE_NON_CONSUMER') as LawCode;
    const lawConf = lawAnswer?.probabilities?.[chosenLaw] ?? 0;
    const stage = (stageAnswer?.choice ?? 'LEVEL_1_GRIEVANCE') as EscalationStage;

    return {
      is_valid_grievance: validProb >= 0.5 && chosenLaw !== 'OUT_OF_SCOPE_NON_CONSUMER',
      valid_probability: validProb,
      law_code: chosenLaw,
      law_confidence: lawConf,
      escalation_stage: stage,
    };
  }

  private handleSarvamError(err: unknown): never {
    const status = (err as { statusCode?: number; status?: number })?.statusCode ??
      (err as { status?: number })?.status;
    if (status === 402) {
      this.logger.error('Sarvam API credits exhausted (HTTP 402) — no retries.');
      throw new HttpException(
        'Sarvam AI credits exhausted (402). Switch AI_PROVIDER=free_fallback in api/.env.',
        HttpStatus.PAYMENT_REQUIRED,
      );
    }
    if (status === 429) {
      this.logger.warn('Sarvam API rate limited (HTTP 429).');
      throw new HttpException(
        'Rate limited by Sarvam AI. Please retry in a few seconds.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    throw err;
  }

  private safeParseJson(jsonText: string | undefined, fallbackText: string) {
    if (jsonText) {
      try {
        const cleaned = jsonText.replace(/```json|```/g, '').trim();
        return ExtractedFactsSchema.parse(JSON.parse(cleaned));
      } catch {
        this.logger.warn('Failed to parse Dictate output_rules JSON; falling back to text heuristics.');
      }
    }
    return {
      primary_brand: null,
      booking_platform: null,
      amount_inr: null,
      issue: fallbackText.trim() || null,
      order_id: null,
      detected_language: 'hi-IN',
    };
  }
}
