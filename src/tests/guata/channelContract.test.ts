import { describe, it, expect } from 'vitest';
import { channelRequestSchema, channelResponseSchema } from '../../services/guata/channelContract';
const request = { sessionId: 'session-test', message: 'Bonito', pageContext: '/descubrams', history: [] };
describe('Guatá Channel contract', () => {
  it('accepts exactly 1500 characters and rejects 1501', () => {
    expect(channelRequestSchema.safeParse({ ...request, message: 'a'.repeat(1500) }).success).toBe(true);
    expect(channelRequestSchema.safeParse({ ...request, message: 'a'.repeat(1501) }).success).toBe(false);
  });
  it('accepts 20 history messages and rejects 21', () => {
    const entry = { role: 'user', content: 'Bonito' };
    expect(channelRequestSchema.safeParse({ ...request, history: Array(20).fill(entry) }).success).toBe(true);
    expect(channelRequestSchema.safeParse({ ...request, history: Array(21).fill(entry) }).success).toBe(false);
  });
  it('only accepts secure WhatsApp CTA destinations', () => {
    expect(channelResponseSchema.safeParse({ reply: 'Olá', whatsappCta: { url: 'https://wa.me/5567992123617', label: 'WhatsApp' } }).success).toBe(true);
    expect(channelResponseSchema.safeParse({ reply: 'Olá', whatsappCta: { url: 'https://example.com', label: 'WhatsApp' } }).success).toBe(false);
    expect(channelResponseSchema.safeParse({ reply: 'Olá', whatsappCta: { url: 'javascript:alert(1)', label: 'WhatsApp' } }).success).toBe(false);
  });
});
