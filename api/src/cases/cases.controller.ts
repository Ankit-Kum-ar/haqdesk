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
      orderIdOverride: parsed.data.order_id,
      amountInrOverride: parsed.data.amount_inr,
      guestSessionId: parsed.data.guest_session_id,
    });
  }

  @Post('extract-document')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async extractDocument(@UploadedFile() file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Please upload a PDF or image invoice/ticket.');
    }
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      throw new BadRequestException('Only PDF, PNG, JPEG, or WEBP files are supported.');
    }
    return this.casesService.extractDocument(file.buffer, file.mimetype, file.originalname);
  }
}
