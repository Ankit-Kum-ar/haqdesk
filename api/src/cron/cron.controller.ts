import { Controller, Headers, Logger, Post, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

@Controller('api/cron')
export class CronController {
  private readonly logger = new Logger(CronController.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  @Post('check-sla')
  async checkSla(@Headers('x-cron-secret') secret?: string) {
    const expected = this.configService.get<string>('CRON_SECRET');
    if (expected && secret !== expected) {
      throw new UnauthorizedException('Invalid x-cron-secret');
    }

    const dueReminders = await this.prisma.slaReminder.findMany({
      where: {
        isSent: false,
        triggerAt: { lte: new Date() },
      },
      include: { case: true },
      take: 50,
    });

    const resendKey = this.configService.get<string>('RESEND_API_KEY');
    let sentCount = 0;

    for (const rem of dueReminders) {
      const toEmail = rem.case.userId;
      if (toEmail && resendKey) {
        const fromAddress =
          this.configService.get<string>('RESEND_FROM') ?? 'HaqDesk <onboarding@resend.dev>';
        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [toEmail],
            subject: `48h SLA Check: ${rem.case.primaryBrand ?? 'Your Escalation'} (${rem.case.publicSlug})`,
            text: `48 hours have passed since you escalated your ${rem.case.primaryBrand ?? ''} complaint. If they haven't replied, escalate to the Appellate Authority or National Consumer Helpline (1915).`,
          }),
        }).catch((err) => {
          this.logger.warn(`Resend failed: ${(err as Error).message}`);
          return null;
        });
        if (resendRes && !resendRes.ok) {
          this.logger.warn(`Resend error (${resendRes.status}): ${await resendRes.text()}`);
        }
      } else {
        this.logger.log(`[SLA Due] Case ${rem.case.publicSlug} (${rem.stage}) -> ${toEmail ?? 'no-email'}`);
      }

      await this.prisma.slaReminder.update({
        where: { id: rem.id },
        data: { isSent: true },
      });
      sentCount++;
    }

    return { checked: dueReminders.length, processed: sentCount };
  }
}
