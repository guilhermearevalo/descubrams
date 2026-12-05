import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';

const processQuestion = vi.hoisted(() => vi.fn());
const getContent = vi.hoisted(() => vi.fn());

vi.mock('@/services/ai', () => ({ guataTrueApiService: { processQuestion } }));
vi.mock('@/services/admin/platformContentService', () => ({ platformContentService: { getContent } }));
vi.mock('@/utils/guataSession', () => ({
  getGuataSessionId: () => 'sessao-teste',
  resetGuataSessionId: () => undefined,
}));

import { useGuataConversation } from '../../hooks/useGuataConversation';

describe('Shared Guatá conversation', () => {
  beforeEach(() => {
    processQuestion.mockReset();
    getContent.mockReset();
    getContent.mockResolvedValue([]);
    sessionStorage.clear();
  });

  it('answers with the guide service and keeps the thread in this tab', async () => {
    const first = renderHook(() => useGuataConversation());
    const second = renderHook(() => useGuataConversation());
    act(() => first.result.current.clear());
    processQuestion.mockImplementation(async (query: { question: string; conversationHistory: string[] }) => ({
      answer: query.question.includes('Duas') ? 'Posso montar o roteiro.' : 'Bonito tem atrações naturais.',
    }));
    await act(async () => { await first.result.current.send('O que fazer em Bonito?', '/descubrams'); });
    expect(second.result.current.messages.map(m => m.text)).toEqual(['O que fazer em Bonito?', 'Bonito tem atrações naturais.']);
    expect(second.result.current.response?.stage).toBe('informacional');
    expect(second.result.current.response?.whatsappCta).toBeNull();
    await act(async () => { await second.result.current.send('Duas pessoas', '/descubrams/guata'); });
    expect(processQuestion.mock.calls[1][0].conversationHistory).toEqual(['O que fazer em Bonito?', 'Bonito tem atrações naturais.']);
    expect(sessionStorage.getItem('guata_channel_conversation')).toContain('Bonito');
    expect(localStorage.getItem('guata_channel_conversation')).toBeNull();
    act(() => second.result.current.clear());
    expect(first.result.current.messages).toHaveLength(0);
  });

  it('offers WhatsApp only when the person wants the agency', async () => {
    getContent.mockResolvedValue([{ content_value: '5567992123617' }]);
    const hook = renderHook(() => useGuataConversation());
    act(() => hook.result.current.clear());
    processQuestion.mockResolvedValue({ answer: 'Posso te encaminhar para a agência.' });
    await act(async () => { await hook.result.current.send('Quero um orçamento de pacote', '/descubrams/guata'); });
    expect(hook.result.current.response?.whatsappCta?.url).toContain('https://wa.me/5567992123617');
    expect(hook.result.current.response?.whatsappCta?.label).toMatch(/WhatsApp/);
  });

  it('does not restore a late response after starting a new conversation', async () => {
    let finish: (value: unknown) => void = () => undefined;
    processQuestion.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const hook = renderHook(() => useGuataConversation());
    act(() => hook.result.current.clear());
    let pending: Promise<void> | undefined;
    act(() => { pending = hook.result.current.send('Bonito', '/descubrams'); });
    expect(hook.result.current.loading).toBe(true);
    act(() => hook.result.current.clear());
    await act(async () => { finish({ answer: 'Resposta antiga' }); await pending; });
    expect(hook.result.current.messages).toEqual([]);
  });
});
