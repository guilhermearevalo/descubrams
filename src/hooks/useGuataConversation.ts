import { useSyncExternalStore } from 'react';
import { guataTrueApiService } from '@/services/ai';
import { platformContentService } from '@/services/admin/platformContentService';
import { getGuataSessionId, resetGuataSessionId } from '@/utils/guataSession';
import type { ChannelResponse, ChannelMessage } from '@/services/guata/channelContract';
import type { GuataPendingMessage } from '@/utils/guataPendingAction';

const KEY = 'guata_channel_conversation';
const AGENCY_INTENT = /ag[eê]ncia|pacote|or[cç]amento|cota[cç][aã]o|contratar|fechar (a )?viagem|roteiro personalizado/i;

type State = { messages: ChannelMessage[]; response: ChannelResponse | null; loading: boolean; error: string | null };
const initial: State = { messages: [], response: null, loading: false, error: null };

function restore(): State {
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (!stored || !Array.isArray(stored.messages)) return initial;
    const response = stored.response?.whatsappCta?.url ? { reply: String(stored.response.reply || ''), whatsappCta: stored.response.whatsappCta } : null;
    return { ...initial, messages: stored.messages.slice(-40).map((m: ChannelMessage) => ({ ...m, timestamp: new Date(m.timestamp) })), response };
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

async function agencyWhatsapp(message: string): Promise<ChannelResponse['whatsappCta']> {
  if (!AGENCY_INTENT.test(message)) return null;
  try {
    const rows = await platformContentService.getContent(['viajar_contact_whatsapp']);
    const digits = String(rows[0]?.content_value || '').replace(/\D/g, '');
    if (digits.length < 10) return null;
    const phone = digits.startsWith('55') ? digits : `55${digits}`;
    const text = encodeURIComponent('Olá! Quero montar uma viagem pelo Mato Grosso do Sul.');
    return { url: `https://wa.me/${phone}?text=${text}`, label: 'Falar com a agência no WhatsApp' };
  } catch {
    return null;
  }
}

export function useGuataConversation() {
  const snapshot = useSyncExternalStore(subscribe, () => state);
  async function send(message: string, _pageContext: string, options: { userId?: string; totem?: boolean } = {}) {
    const text = message.trim();
    if (!text || state.loading) return;
    if (text.length > 1500) { update({ ...state, error: 'Envie mensagens com até 1.500 caracteres.' }); return; }
    const requestGeneration = generation;
    const history = state.messages.slice(-20).map(m => m.text);
    const isFirstUserMessage = !state.messages.some(m => m.isUser);
    update({ ...state, error: null, loading: true, messages: [...state.messages, { id: crypto.randomUUID(), text, isUser: true, timestamp: new Date() }] });
    try {
      const [result, whatsappCta] = await Promise.all([
        guataTrueApiService.processQuestion({
          question: text,
          userId: options.userId || 'publico',
          sessionId: getGuataSessionId(),
          userLocation: 'Mato Grosso do Sul',
          conversationHistory: history,
          isTotemVersion: options.totem || false,
          isFirstUserMessage,
        }),
        agencyWhatsapp(text),
      ]);
      if (generation !== requestGeneration) return;
      const answer = result.answer?.trim() || 'Não consegui montar uma resposta agora. Pode reformular a pergunta?';
      update({
        ...state,
        loading: false,
        error: null,
        response: { reply: answer, stage: 'informacional', whatsappCta: whatsappCta ?? null },
        messages: [...state.messages, { id: crypto.randomUUID(), text: answer, isUser: false, timestamp: new Date() }],
      });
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
  function resume(messages: GuataPendingMessage[]) {
    if (!messages.length || state.loading) return;
    generation++;
    update({ ...initial, messages: messages.slice(-40).map(message => ({
      id: crypto.randomUUID(), text: message.text, isUser: message.isUser,
      timestamp: message.timestamp ? new Date(message.timestamp) : new Date(),
    })) });
  }
  return { ...snapshot, send, clear, resume };
}
