import { z } from 'zod';

export const AnalyzeCaseTextSchema = z.object({
  text: z.string().min(1).max(4000).optional(),
  brand_override: z.string().min(1).max(120).optional(),
  guest_session_id: z.string().uuid().optional(),
});

export type AnalyzeCaseTextDto = z.infer<typeof AnalyzeCaseTextSchema>;
