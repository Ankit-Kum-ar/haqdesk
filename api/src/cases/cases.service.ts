import { Inject, Injectable } from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AI_PROVIDER_TOKEN } from '../ai/ai-provider.interface';
import type {
  ExtractedFacts,
  IAiProvider,
  PrismDecision,
} from '../ai/ai-provider.interface';

export interface AnalyzeCaseInput {
  fileBuffer?: Buffer;
  mimeType?: string;
  text?: string;
  brandOverride?: string;
  guestSessionId?: string;
}

@Injectable()
export class CasesService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(AI_PROVIDER_TOKEN) private readonly aiProvider: IAiProvider,
  ) {}

  async analyzeCase(input: AnalyzeCaseInput) {
    let facts: ExtractedFacts;
    let audioSha256: string | null = null;

    if (input.fileBuffer) {
      audioSha256 = createHash('sha256').update(input.fileBuffer).digest('hex');
      facts = await this.aiProvider.extractFactsFromAudio(
        input.fileBuffer,
        input.mimeType || 'audio/webm',
      );
    } else if (input.text?.trim()) {
      facts = await this.aiProvider.extractFactsFromText(input.text.trim());
    } else {
      return {
        gate: 'RED',
        reason: 'EMPTY_INPUT',
        message: 'Please record a short voice rant or type your complaint.',
      };
    }

    if (input.brandOverride?.trim()) {
      facts.primary_brand = input.brandOverride.trim();
    }

    const decision: PrismDecision = await this.aiProvider.classifyLawAndGate(facts);

    // 1. RED GATE: Non-consumer / gibberish / out of scope
    if (!decision.is_valid_grievance || decision.law_code === 'OUT_OF_SCOPE_NON_CONSUMER') {
      return {
        gate: 'RED',
        law_code: decision.law_code,
        confidence: decision.valid_probability,
        message:
          'This does not appear to be a company consumer dispute. For personal fraud/theft or cybercrime, please report on cybercrime.gov.in or call 1930.',
        redirect_url: 'https://cybercrime.gov.in',
        extracted: facts,
      };
    }

    // 2. YELLOW GATE: Missing must-have brand or issue
    if (!facts.primary_brand || !facts.issue) {
      const missingFields: string[] = [];
      if (!facts.primary_brand) missingFields.push('primary_brand');
      if (!facts.issue) missingFields.push('issue');

      return {
        gate: 'YELLOW',
        law_code: decision.law_code,
        missing_fields: missingFields,
        suggested_brands: ['IndiGo', 'Air India', 'Amazon', 'Flipkart', 'LG', 'Airtel'],
        message: 'Quick Fix: Please tap the brand you are complaining about.',
        extracted: facts,
      };
    }

    // 3. GREEN GATE: Deterministic Postgres Lookup (Legal Playbook + Brand Nodal Officer)
    const playbook = await this.prisma.legalPlaybook.findUnique({
      where: { lawCode: decision.law_code },
    });

    const normalizedBrand = facts.primary_brand.toLowerCase();
    const matchedBrand = await this.prisma.brandNodalOfficer.findFirst({
      where: {
        OR: [
          { brandName: { equals: facts.primary_brand, mode: 'insensitive' } },
          { aliases: { has: normalizedBrand } },
        ],
      },
    });

    const publicSlug = `hq-${randomUUID().slice(0, 6)}`;
    const guestSessionId = input.guestSessionId || randomUUID();

    const savedCase = await this.prisma.case.create({
      data: {
        publicSlug,
        guestSessionId,
        audioSha256,
        detectedLanguage: facts.detected_language,
        primaryBrand: matchedBrand?.brandName ?? facts.primary_brand,
        bookingPlatform: facts.booking_platform,
        lawCode: decision.law_code,
        escalationStage: 'LEVEL_1_GRIEVANCE',
        extractedJson: facts as unknown as object,
        status: 'DRAFTED',
      },
    });

    return {
      gate: 'GREEN',
      public_slug: savedCase.publicSlug,
      law_code: decision.law_code,
      law_confidence: decision.law_confidence,
      extracted: facts,
      legal_playbook: playbook,
      nodal_officer: matchedBrand
        ? {
            brand_name: matchedBrand.brandName,
            official_domain: matchedBrand.officialDomain,
            grievance_email: matchedBrand.grievanceEmail,
            nodal_email: matchedBrand.nodalEmail,
            appellate_email: matchedBrand.appellateEmail,
            is_verified_db: matchedBrand.isVerifiedDb,
          }
        : null,
    };
  }
}
