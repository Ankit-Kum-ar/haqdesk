import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';
import { BrandNodalOfficer } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { scrubPii } from './pii-scrubber';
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
  orderIdOverride?: string;
  amountInrOverride?: number;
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

      // 5-minute SHA-256 idempotency cache (prevents double-click credit burn)
      const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000);
      const cachedCase = await this.prisma.case.findFirst({
        where: {
          audioSha256,
          createdAt: { gte: fiveMinsAgo },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (cachedCase && cachedCase.lawCode) {
        const [playbook, matchedBrand] = await Promise.all([
          this.prisma.legalPlaybook.findUnique({
            where: { lawCode: cachedCase.lawCode },
          }),
          cachedCase.primaryBrand
            ? this.prisma.brandNodalOfficer.findFirst({
                where: {
                  brandName: {
                    equals: cachedCase.primaryBrand,
                    mode: 'insensitive',
                  },
                },
              })
            : Promise.resolve(null),
        ]);

        return {
          gate: 'GREEN',
          cached: true,
          public_slug: cachedCase.publicSlug,
          law_code: cachedCase.lawCode,
          escalation_stage: cachedCase.escalationStage ?? 'LEVEL_1_GRIEVANCE',
          extracted: cachedCase.extractedJson,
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

    // Scrub accidental PII (card, Aadhaar, OTP) before Prism or DB save
    facts.raw_text = scrubPii(facts.raw_text);
    if (facts.issue) {
      facts.issue = scrubPii(facts.issue);
    }

    if (input.brandOverride?.trim()) {
      facts.primary_brand = input.brandOverride.trim();
    }
    if (input.orderIdOverride?.trim()) {
      facts.order_id = input.orderIdOverride.trim();
    }
    if (input.amountInrOverride !== undefined) {
      facts.amount_inr = input.amountInrOverride;
    }

    const decision: PrismDecision =
      await this.aiProvider.classifyLawAndGate(facts);

    // 1. RED GATE: Non-consumer / gibberish / out of scope
    if (
      !decision.is_valid_grievance ||
      decision.law_code === 'OUT_OF_SCOPE_NON_CONSUMER'
    ) {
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

      const sectorBrands = await this.prisma.brandNodalOfficer.findMany({
        where: { sectorCode: decision.law_code },
        select: { brandName: true },
        take: 8,
      });

      return {
        gate: 'YELLOW',
        law_code: decision.law_code,
        missing_fields: missingFields,
        suggested_brands:
          sectorBrands.length > 0
            ? sectorBrands.map((b) => b.brandName)
            : ['IndiGo', 'Air India', 'Amazon', 'Flipkart', 'LG', 'Airtel'],
        message: 'Quick Fix: Please tap the brand you are complaining about.',
        extracted: facts,
      };
    }

    // 3. GREEN GATE: Deterministic Postgres Lookup (Legal Playbook + Brand Nodal Officer)
    const playbook = await this.prisma.legalPlaybook.findUnique({
      where: { lawCode: decision.law_code },
    });

    const normalizedBrand = facts.primary_brand.toLowerCase();
    let matchedBrand: BrandNodalOfficer | null =
      await this.prisma.brandNodalOfficer.findFirst({
        where: {
          OR: [
            { brandName: { equals: facts.primary_brand, mode: 'insensitive' } },
            { aliases: { has: normalizedBrand } },
          ],
        },
      });

    // pg_trgm fuzzy fallback if exact/alias lookup misses
    if (!matchedBrand) {
      const fuzzyMatches = await this.prisma.$queryRaw<BrandNodalOfficer[]>`
        SELECT id, brand_name AS "brandName", aliases, sector_code AS "sectorCode",
               official_domain AS "officialDomain", grievance_email AS "grievanceEmail",
               nodal_email AS "nodalEmail", appellate_email AS "appellateEmail",
               is_verified_db AS "isVerifiedDb"
        FROM brand_nodal_officers
        WHERE similarity(brand_name, ${facts.primary_brand}) > 0.3
        ORDER BY similarity(brand_name, ${facts.primary_brand}) DESC
        LIMIT 1
      `.catch(() => [] as BrandNodalOfficer[]);
      matchedBrand = fuzzyMatches[0] ?? null;
    }

    const brandDisplay = matchedBrand?.brandName ?? facts.primary_brand;

    let fallbackLookedUp: {
      official_domain: string;
      grievance_email: string;
      nodal_email: string | null;
    } | null = null;

    if (!matchedBrand) {
      const lookedUp = await this.aiProvider.lookupUnlistedBrandEmail(
        brandDisplay,
        decision.law_code,
      );
      if (lookedUp) {
        fallbackLookedUp = lookedUp;
        matchedBrand = await this.prisma.brandNodalOfficer
          .create({
            data: {
              brandName: brandDisplay,
              aliases: [brandDisplay.toLowerCase()],
              sectorCode: decision.law_code,
              officialDomain: lookedUp.official_domain,
              grievanceEmail: lookedUp.grievance_email,
              nodalEmail: lookedUp.nodal_email,
              isVerifiedDb: false,
            },
          })
          .catch(() => null);
      }
    }

    const draft = await this.aiProvider.generateLegalDraft({
      facts,
      lawCode: decision.law_code,
      clauseTitle: playbook?.clauseTitle ?? decision.law_code,
      verifiedClauseText:
        playbook?.verifiedClauseText ??
        'Applicable Indian consumer protection rules.',
      brandName: brandDisplay,
      escalationStage: decision.escalation_stage,
    });

    const audioBase64 = await this.aiProvider.synthesizeVoiceSummary(
      draft.spoken_summary,
      facts.detected_language,
    );

    const publicSlug = `hq-${randomUUID().slice(0, 6)}`;
    const guestSessionId = input.guestSessionId || randomUUID();

    const savedCase = await this.prisma.case.create({
      data: {
        publicSlug,
        guestSessionId,
        audioSha256,
        detectedLanguage: facts.detected_language,
        primaryBrand: brandDisplay,
        bookingPlatform: facts.booking_platform,
        lawCode: decision.law_code,
        escalationStage: decision.escalation_stage,
        extractedJson: facts as unknown as object,
        draftSubject: draft.draft_subject,
        draftBody: draft.draft_body,
        nchPacketJson: draft.nch_packet_json as unknown as object,
        status: 'DRAFTED',
      },
    });

    return {
      gate: 'GREEN',
      cached: false,
      public_slug: savedCase.publicSlug,
      law_code: decision.law_code,
      law_confidence: decision.law_confidence,
      escalation_stage: decision.escalation_stage,
      extracted: facts,
      legal_playbook: playbook,
      draft_subject: draft.draft_subject,
      draft_body: draft.draft_body,
      nch_packet_json: draft.nch_packet_json,
      spoken_summary: draft.spoken_summary,
      audio_base64: audioBase64,
      nodal_officer: matchedBrand
        ? {
            brand_name: matchedBrand.brandName,
            official_domain: matchedBrand.officialDomain,
            grievance_email: matchedBrand.grievanceEmail,
            nodal_email: matchedBrand.nodalEmail,
            appellate_email: matchedBrand.appellateEmail,
            is_verified_db: matchedBrand.isVerifiedDb,
          }
        : fallbackLookedUp
          ? {
              brand_name: brandDisplay,
              official_domain: fallbackLookedUp.official_domain,
              grievance_email: fallbackLookedUp.grievance_email,
              nodal_email: fallbackLookedUp.nodal_email,
              appellate_email: null,
              is_verified_db: false,
            }
          : null,
    };
  }

  async extractDocument(
    fileBuffer: Buffer,
    mimeType: string,
    filename: string,
  ) {
    return this.aiProvider.extractDocumentFacts(fileBuffer, mimeType, filename);
  }

  async getCaseBySlug(publicSlug: string) {
    const existingCase = await this.prisma.case.findUnique({
      where: { publicSlug },
      include: { slaReminders: true },
    });
    if (!existingCase) {
      throw new NotFoundException(`Case ${publicSlug} not found`);
    }

    const playbook = existingCase.lawCode
      ? await this.prisma.legalPlaybook.findUnique({ where: { lawCode: existingCase.lawCode } })
      : null;

    const matchedBrand = existingCase.primaryBrand
      ? await this.prisma.brandNodalOfficer.findFirst({
          where: { brandName: { equals: existingCase.primaryBrand, mode: 'insensitive' } },
        })
      : null;

    const ackReminder = existingCase.slaReminders.find((r) => r.stage === 'ACK_CHECK_48H');

    return {
      gate: 'GREEN',
      public_slug: existingCase.publicSlug,
      law_code: existingCase.lawCode,
      escalation_stage: existingCase.escalationStage,
      extracted: existingCase.extractedJson,
      legal_playbook: playbook,
      draft_subject: existingCase.draftSubject,
      draft_body: existingCase.draftBody,
      nch_packet_json: existingCase.nchPacketJson,
      sla_trigger_at: ackReminder ? ackReminder.triggerAt.toISOString() : null,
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

  async markCaseSent(publicSlug: string, email: string) {
    const existingCase = await this.prisma.case.findUnique({
      where: { publicSlug },
      include: { slaReminders: true },
    });
    if (!existingCase) {
      throw new Error(`Case ${publicSlug} not found`);
    }

    const existingAck = existingCase.slaReminders.find(
      (r) => r.stage === 'ACK_CHECK_48H',
    );
    if (existingAck) {
      return {
        status: 'SENT',
        public_slug: publicSlug,
        trigger_at: existingAck.triggerAt.toISOString(),
        already_scheduled: true,
      };
    }

    const now = Date.now();
    const ack48h = new Date(now + 48 * 60 * 60 * 1000);
    const appellate7d = new Date(now + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.case.update({
      where: { id: existingCase.id },
      data: {
        status: 'SENT',
        userId: email,
        slaReminders: {
          create: [
            { triggerAt: ack48h, stage: 'ACK_CHECK_48H' },
            { triggerAt: appellate7d, stage: 'APPELLATE_7D' },
          ],
        },
      },
    });

    return {
      status: 'SENT',
      public_slug: publicSlug,
      trigger_at: ack48h.toISOString(),
      already_scheduled: false,
    };
  }
}
