import { useSyncExternalStore } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getGuataSessionId, resetGuataSessionId } from '@/utils/guataSession';
import { channelResponseSchema, type ChannelResponse, type ChannelMessage } from '@/services/guata/channelContract';

const KEY = 'guata_channel_conversation';
type State = { messages: ChannelMessage[]; response: ChannelResponse | null; loading: boolean; error: string | null };
const initial: State = { messages: [], response: null, loading: false, error: null };
function restore(): State {
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (!stored || !Array.isArray(stored.messages)) return initial;
    return { ...initial, messages: stored.messages.slice(-40).map((m: ChannelMessage) => ({ ...m, timestamp: new Date(m.timestamp) })), response: stored.response ? channelResponseSchema.parse(stored.response) : null };
  } catch { return initial; }
}
let state = restore();
let generation = 0;
const listeners = new Set<() => void>();
function update(next: State) {
  state = next;
  try { sessionStorage.setItem(KEY, JSON.stringify({ messages: next.messages.slice(-40), response: next.response })); } catch { /* Storage can be unavailable. */ }
  listeners.forEach(listener => listener());
}
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }

export function useGuataConversation() {
  const snapshot = useSyncExternalStore(subscribe, () => state);
  async function send(message: string, pageContext: string) {
    const text = message.trim();
    if (!text || state.loading) return;
    if (text.length > 1500) { update({ ...state, error: 'Envie mensagens com até 1.500 caracteres.' }); return; }
    const requestGeneration = generation;
    const history = state.messages.slice(-20).map(m => ({ role: m.isUser ? 'user' as const : 'assistant' as const, content: m.text }));
    const lead = state.response?.lead;
    update({ ...state, error: null, loading: true, messages: [...state.messages, { id: crypto.randomUUID(), text, isUser: true, timestamp: new Date() }] });
    try {
      const { data, error } = await supabase.functions.invoke('guata-channel-chat', { body: { sessionId: getGuataSessionId(), message: text, pageContext, history, ...(lead ? { lead } : {}) } });
      if (error) {
        const status = (error as { context?: { status?: number } }).context?.status;
        throw new Error(status === 429 ? 'Aguarde um instante antes de enviar outra mensagem.' : 'O Guatá está indisponível no momento. Tente novamente em instantes.');
      }
      const response = channelResponseSchema.parse(data);
      if (generation !== requestGeneration) return;
      update({ ...state, response, loading: false, messages: [...state.messages, { id: crypto.randomUUID(), text: response.reply, isUser: false, timestamp: new Date() }] });
    } catch (error) {
      if (generation !== requestGeneration) return;
      update({ ...state, loading: false, error: error instanceof Error ? error.message : 'Não foi possível enviar. Tente novamente.' });
    }
  }
  function clear() {
    generation++;
    resetGuataSessionId();
    update(initial);
    try { sessionStorage.removeItem(KEY); } catch { /* No persistence available. */ }
  }
  return { ...snapshot, send, clear };
}
