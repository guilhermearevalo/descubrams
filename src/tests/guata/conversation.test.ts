import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
const invoke = vi.hoisted(() => vi.fn());
vi.mock('../../integrations/supabase/client', () => ({ supabase: { functions: { invoke } } }));
import { useGuataConversation } from '../../hooks/useGuataConversation';
describe('Shared Guatá conversation', () => {
  beforeEach(() => { invoke.mockReset(); });
  it('shares messages and lead across readers and persists only in the tab', async () => {
    const first = renderHook(() => useGuataConversation());
    const second = renderHook(() => useGuataConversation());
    act(() => first.result.current.clear());
    invoke.mockResolvedValue({ data: { reply: 'Bonito tem atrações naturais.', lead: { destino: 'Bonito' }, stage: 'qualificando' }, error: null });
    await act(async () => { await first.result.current.send('O que fazer em Bonito?', '/descubrams'); });
    expect(second.result.current.messages.map(m => m.text)).toEqual(['O que fazer em Bonito?', 'Bonito tem atrações naturais.']);
    await act(async () => { await second.result.current.send('Duas pessoas', '/descubrams/guata'); });
    expect(invoke.mock.calls[1][1].body.lead).toEqual({ destino: 'Bonito' });
    expect(invoke.mock.calls[1][1].body.history).toHaveLength(2);
    expect(sessionStorage.getItem('guata_channel_conversation')).toContain('Bonito');
    expect(localStorage.getItem('guata_channel_conversation')).toBeNull();
    act(() => second.result.current.clear());
    expect(first.result.current.messages).toHaveLength(0);
  });
  it('does not restore a late response after starting a new conversation', async () => {
    let finish: (value: unknown) => void = () => undefined;
    invoke.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const hook = renderHook(() => useGuataConversation());
    act(() => hook.result.current.clear());
    let pending: Promise<void> | undefined;
    act(() => { pending = hook.result.current.send('Bonito', '/descubrams'); });
    await waitFor(() => expect(hook.result.current.loading).toBe(true));
    act(() => hook.result.current.clear());
    await act(async () => { finish({ data: { reply: 'Resposta antiga' }, error: null }); await pending; });
    expect(hook.result.current.messages).toEqual([]);
  });
});
