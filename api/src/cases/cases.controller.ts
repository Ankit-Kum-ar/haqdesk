import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AnalyzeCaseTextSchema } from './dto/analyze-case.dto';
import { CasesService } from './cases.service';

@Controller('api/cases')
export class CasesController {
  constructor(private readonly casesService: CasesService) {}

  @Post('analyze')
  @UseInterceptors(
    FileInterceptor('audio', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async analyze(
    @UploadedFile() audio?: Express.Multer.File,
    @Body() body?: Record<string, unknown>,
  ) {
    const parsed = AnalyzeCaseTextSchema.safeParse(body ?? {});
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    return this.casesService.analyzeCase({
      fileBuffer: audio?.buffer,
      mimeType: audio?.mimetype,
      text: parsed.data.text,
      brandOverride: parsed.data.brand_override,
      guestSessionId: parsed.data.guest_session_id,
    });
  }
}
