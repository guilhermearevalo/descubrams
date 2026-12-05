import { z } from 'zod';

export const channelRequestSchema = z.object({
  sessionId: z.string().min(1).max(100),
  message: z.string().trim().min(1).max(1500),
  pageContext: z.string().max(300),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(12000) })).max(20),
  lead: z.record(z.string(), z.unknown()).optional(),
});
export const channelResponseSchema = z.object({
  reply: z.string().min(1).max(12000),
  lead: z.record(z.string(), z.unknown()).optional(),
  stage: z.enum(['informacional', 'qualificando', 'pronto_para_cotacao']).optional(),
  whatsappCta: z.object({
    url: z.string().url().refine(url => new URL(url).protocol === 'https:' && new URL(url).hostname === 'wa.me'),
    label: z.string().max(150),
  }).nullable().optional(),
});
export type ChannelResponse = z.infer<typeof channelResponseSchema>;
export type ChannelMessage = { id: string; text: string; isUser: boolean; timestamp: Date };
