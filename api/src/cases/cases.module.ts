import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { CasesController } from './cases.controller';
import { CasesService } from './cases.service';

@Module({
  imports: [AiModule],
  controllers: [CasesController],
  providers: [CasesService],
})
export class CasesModule {}
