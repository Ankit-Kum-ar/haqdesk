import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    const adapter = new PrismaPg(
      { connectionString: process.env.DATABASE_URL },
      { schema: 'haqdesk' },
    );
    super({ adapter });
  }
  async onModuleInit() {
    if (process.env.DATABASE_URL) {
      await this.$connect().catch((err) => {
        console.warn('Database connection deferred (is Docker Postgres running?):', err.message);
      });
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
