import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AI_PROVIDER_TOKEN } from './ai-provider.interface';
import { FallbackProvider } from './fallback.provider';
import { SarvamProvider } from './sarvam.provider';

@Module({
  providers: [
    SarvamProvider,
    FallbackProvider,
    {
      provide: AI_PROVIDER_TOKEN,
      inject: [ConfigService, SarvamProvider, FallbackProvider],
      useFactory: (
        config: ConfigService,
        sarvam: SarvamProvider,
        fallback: FallbackProvider,
      ) => {
        const mode = config.get<string>('AI_PROVIDER') ?? 'sarvam';
        if (mode === 'free_fallback') {
          return fallback;
        }
        return sarvam;
      },
    },
  ],
  exports: [AI_PROVIDER_TOKEN],
})
export class AiModule {}
