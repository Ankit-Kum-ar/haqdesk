import { z } from 'zod';

export const AnalyzeCaseTextSchema = z.object({
  text: z.string().min(1).max(4000).optional(),
  brand_override: z.string().min(1).max(120).optional(),
  order_id: z.string().min(1).max(64).optional(),
  amount_inr: z.coerce.number().positive().optional(),
  guest_session_id: z.string().uuid().optional(),
});

export type AnalyzeCaseTextDto = z.infer<typeof AnalyzeCaseTextSchema>;
