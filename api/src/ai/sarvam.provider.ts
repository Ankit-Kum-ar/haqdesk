import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SarvamAIClient } from 'sarvamai';
import { z } from 'zod';
import {
  EscalationStage,
  ExtractedFacts,
  IAiProvider,
  LawCode,
  LegalDraftInput,
  LegalDraftResult,
  PrismDecision,
  UnlistedBrandResult,
} from './ai-provider.interface';
import { getLanguageConfig, getLocalizedFallbackSummary } from '../common/language-config.map';

const ExtractedFactsSchema = z.object({
  primary_brand: z.string().nullable().default(null),
  booking_platform: z.string().nullable().default(null),
  amount_inr: z.number().nullable().default(null),
  issue: z.string().nullable().default(null),
  order_id: z.string().nullable().default(null),
  detected_language: z.string().default('hi-IN'),
});

const LegalDraftSchema = z.object({
  draft_subject: z.string().min(1),
  draft_body: z.string().min(1),
  nch_packet_json: z.object({
    company: z.string(),
    sector: z.string(),
    amount_inr: z.number().nullable(),
    order_id: z.string().nullable(),
    grievance_summary: z.string(),
    law_cited: z.string(),
  }),
  spoken_summary: z.string().min(1),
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
  { word: 'LG', sounds_like: ['l g', 'el jee'], description: 'Electronics brand' },
  { word: 'Samsung', sounds_like: ['samsung'], description: 'Electronics brand' },
  { word: 'Airtel', sounds_like: ['airtel'], description: 'Telecom operator' },
  { word: 'Jio', sounds_like: ['jio'], description: 'Telecom operator' },
  { word: 'SBI', sounds_like: ['s b i'], description: 'Indian bank' },
  { word: 'Paytm', sounds_like: ['paytm'], description: 'Payments app' },
  { word: 'PhonePe', sounds_like: ['phone pe'], description: 'Payments app' },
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
          'Return ONLY a valid JSON object with keys: primary_brand (string|null), booking_platform (string|null), amount_inr (number|null), issue (string|null), order_id (string|null), detected_language (BCP-47 string like hi-IN, ta-IN, en-IN). IMPORTANT: Translate "issue" into clear English. Transliterate "primary_brand" to its standard English brand name (e.g. LG, IndiGo, Amazon). Format "order_id" as uppercase alphanumeric ASCII with no spaces (e.g. LG90421). Set missing fields strictly to null.',
      });
    } catch (err) {
      this.handleSarvamError(err);
    }

    if (response.degraded || !response.text?.trim()) {
      this.logger.warn(`Sarvam Dictate degraded (${response.degraded}); falling back to Saaras v4.`);
      try {
        const sttRes = await this.client.speechToText.transcribe({
          file,
          model: 'saaras:v4' as never,
          mode: 'translate' as never,
        });
        if (sttRes?.transcript) {
          return {
            raw_text: sttRes.transcript,
            primary_brand: null,
            booking_platform: null,
            amount_inr: null,
            issue: sttRes.transcript.trim(),
            order_id: null,
            detected_language: (sttRes as { language_code?: string }).language_code ?? 'hi-IN',
          };
        }
      } catch (sttErr) {
        this.logger.warn(`Saaras v4 fallback failed: ${(sttErr as Error).message}`);
      }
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

    if (!primaryBrand) {
      try {
        const res = await this.client.chat.completions({
          model: 'sarvam-105b' as never,
          max_tokens: 512,
          messages: [
            {
              role: 'user',
              content: `Extract the company/brand name from this consumer complaint, or return null if none is mentioned. Return ONLY JSON: {"primary_brand": string | null}.\nText: "${text}"`,
            },
          ],
        });
        const raw = res.choices?.[0]?.message?.content ?? '';
        const cleaned = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json|```/g, '').trim();
        const match = cleaned.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(match ? match[0] : cleaned) as { primary_brand?: string | null };
        if (parsed.primary_brand) {
          primaryBrand = parsed.primary_brand;
        }
      } catch {
        // Ignore and let YELLOW gate ask the user
      }
    }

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

  async generateLegalDraft(input: LegalDraftInput): Promise<LegalDraftResult> {
    const langConfig = getLanguageConfig(input.facts.detected_language);
    const orderPlaceholder = input.facts.order_id || '[ENTER ORDER ID]';
    const amountStr = input.facts.amount_inr ? `INR ${input.facts.amount_inr}` : '[ENTER AMOUNT]';

    const prompt = [
      `You are an Indian consumer rights legal assistant. Return ONLY valid JSON (no markdown) with keys: draft_subject, draft_body, nch_packet_json, spoken_summary.`,
      `Rules:`,
      `1. draft_body MUST be formal English, <= 950 characters (strictly under 1000 chars for mailto: compatibility).`,
      `2. Use clean placeholders like ${orderPlaceholder} and ${amountStr} if missing.`,
      `3. Cite this exact law: ${input.clauseTitle} — ${input.verifiedClauseText}`,
      `4. spoken_summary MUST be 2-3 natural, conversational sentences in ${langConfig.displayName} (${langConfig.code}) explaining to the user in their own language: (a) which law protects them (${input.clauseTitle}), (b) that their formal English email to ${input.brandName}'s Nodal Officer is ready with a 48-hour reply SLA, and (c) to tap "Open in Gmail Web" below to send it right away.`,
      `5. nch_packet_json must have: company, sector, amount_inr (number|null), order_id (string|null), grievance_summary, law_cited.`,
      `Input: Brand=${input.brandName}, Stage=${input.escalationStage}, Amount=${amountStr}, Order=${orderPlaceholder}, Issue=${input.facts.issue ?? input.facts.raw_text}`,
    ].join('\n');

    try {
      const response = await this.client.chat.completions({
        model: 'sarvam-105b' as never,
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }],
      });

      const content = response.choices?.[0]?.message?.content ?? '';
      const withoutThink = content.replace(/<think>[\s\S]*?<\/think>/gi, '');
      const cleaned = withoutThink.replace(/```json|```/g, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      const parsed = LegalDraftSchema.parse(JSON.parse(jsonMatch ? jsonMatch[0] : cleaned));
      return {
        ...parsed,
        draft_body: parsed.draft_body.slice(0, 1000),
      };
    } catch (err) {
      if ((err as { statusCode?: number; status?: number })?.statusCode === 402 ||
          (err as { status?: number })?.status === 402) {
        this.handleSarvamError(err);
      }
      this.logger.warn(
        `Sarvam 105B draft fallback triggered: ${(err as Error).message}`,
      );
      return {
        draft_subject: `Formal Grievance: ${input.brandName} — ${input.lawCode} (${orderPlaceholder})`,
        draft_body: `Dear Grievance / Nodal Officer,\n\nRegarding Order/Ref ${orderPlaceholder} (${amountStr}) with ${input.brandName}:\n\n${input.facts.issue ?? input.facts.raw_text}\n\nUnder ${input.clauseTitle}, ${input.verifiedClauseText}\n\nPlease resolve within 48 hours or I will escalate to NCH.\n\nRegards,\n[YOUR NAME]`.slice(0, 1000),
        nch_packet_json: {
          company: input.brandName,
          sector: input.lawCode,
          amount_inr: input.facts.amount_inr,
          order_id: input.facts.order_id,
          grievance_summary: input.facts.issue ?? input.facts.raw_text,
          law_cited: input.clauseTitle,
        },
        spoken_summary: getLocalizedFallbackSummary(
          input.brandName,
          input.lawCode,
          input.facts.detected_language,
        ),
      };
    }
  }

  async synthesizeVoiceSummary(text: string, languageCode: string): Promise<string | null> {
    const langConfig = getLanguageConfig(languageCode);
    try {
      const response = await this.client.textToSpeech.convert({
        text: text.slice(0, 300),
        language_code: langConfig.bulbulCode,
        speaker: langConfig.speaker,
        model: 'bulbul:v4-flash',
        enable_preprocessing: true,
      } as never);
      return response.audios?.[0] ?? null;
    } catch (err) {
      this.logger.warn(`Bulbul TTS skipped: ${(err as Error).message}`);
      return null;
    }
  }

  async lookupUnlistedBrandEmail(
    brandName: string,
    lawCode: LawCode,
  ): Promise<UnlistedBrandResult | null> {
    const prompt = [
      `Find the official Indian customer grievance / nodal officer email for "${brandName}" (sector: ${lawCode}).`,
      `Return ONLY valid JSON: { "official_domain": "example.com", "grievance_email": "grievance@example.com", "nodal_email": "nodal@example.com" | null }.`,
      `Never use gmail.com, yahoo.com, or outlook.com.`,
    ].join('\n');

    // Tier-2: Sarvam Cowork managed-agent lookup (8s bounded timeout)
    try {
      const apiKey = this.configService.get<string>('SARVAM_API_KEY') ?? '';
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const coworkRes = await fetch('https://api.sarvam.ai/v1/cowork/runs', {
        method: 'POST',
        headers: {
          'api-subscription-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          tools: ['web_search'],
        }),
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));

      if (coworkRes.ok) {
        const coworkData = (await coworkRes.json()) as { output?: string };
        if (coworkData?.output) {
          const cleaned = coworkData.output.replace(/```json|```/g, '').trim();
          const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
          const parsed = z
            .object({
              official_domain: z.string().min(3),
              grievance_email: z.string().email(),
              nodal_email: z.string().email().nullable().default(null),
            })
            .parse(JSON.parse(jsonMatch ? jsonMatch[0] : cleaned));
          const blocked = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'];
          if (!blocked.some((d) => parsed.grievance_email.toLowerCase().endsWith(d))) {
            return parsed;
          }
        }
      }
    } catch {
      this.logger.warn(`Sarvam Cowork lookup fell back to 105B for ${brandName}`);
    }

    try {
      const response = await this.client.chat.completions({
        model: 'sarvam-105b' as never,
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }],
      });
      const content = response.choices?.[0]?.message?.content ?? '';
      const cleaned = content.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json|```/g, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      const parsed = z
        .object({
          official_domain: z.string().min(3),
          grievance_email: z.string().email(),
          nodal_email: z.string().email().nullable().default(null),
        })
        .parse(JSON.parse(jsonMatch ? jsonMatch[0] : cleaned));

      const blocked = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'];
      if (blocked.some((d) => parsed.grievance_email.toLowerCase().endsWith(d))) {
        return null;
      }
      return parsed;
    } catch (err) {
      this.logger.warn(`Unlisted brand lookup failed for ${brandName}: ${(err as Error).message}`);
      return null;
    }
  }

  async translateSummary(text: string, targetLang: string): Promise<string> {
    const langConfig = getLanguageConfig(targetLang);
    if (langConfig.code === 'en-IN') return text;
    try {
      const res = await this.client.text.translate({
        input: text.slice(0, 500),
        source_language_code: 'en-IN' as never,
        target_language_code: langConfig.code as never,
        model: 'mayura:v1' as never,
      });
      return res.translated_text || text;
    } catch (err) {
      this.logger.warn(`Sarvam Translate skipped: ${(err as Error).message}`);
      return text;
    }
  }

  async extractDocumentFacts(
    fileBuffer: Buffer,
    mimeType: string,
    filename: string,
  ): Promise<Partial<ExtractedFacts>> {
    try {
      const docAi = (this.client as unknown as { documentIntelligence?: Record<string, unknown> })
        .documentIntelligence;
      if (docAi && typeof (docAi as { createJob?: unknown }).createJob === 'function') {
        const file = new File([new Uint8Array(fileBuffer)], filename, { type: mimeType });
        const job = await (
          docAi as { createJob: (args: Record<string, unknown>) => Promise<{ job_id?: string }> }
        ).createJob({
          file,
          language: 'en-IN',
        });
        if (job?.job_id) {
          this.logger.log(`Document AI job created: ${job.job_id}`);
        }
      }
    } catch (err) {
      this.logger.warn(`Document AI job skipped: ${(err as Error).message}`);
    }

    // Fast in-memory text extraction for PDFs / text-bearing documents
    const rawStr = fileBuffer.toString('latin1');
    const printable = rawStr.replace(/[^\x20-\x7E\n]/g, ' ').replace(/\s+/g, ' ');
    const facts = await this.extractFactsFromText(printable);
    return {
      primary_brand: facts.primary_brand,
      order_id: facts.order_id,
      amount_inr: facts.amount_inr,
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
