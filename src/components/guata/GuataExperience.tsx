import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { RotateCcw } from 'lucide-react';
import GuataChat from './GuataChat';
import SuggestionQuestions from './SuggestionQuestions';
import GuataChannelDetails from './GuataChannelDetails';
import { Button } from '@/components/ui/button';
import { useGuataInput } from '@/hooks/useGuataInput';
import { useGuataConversation } from '@/hooks/useGuataConversation';
import { useGuataPendingResume } from '@/hooks/useGuataPendingResume';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { getGuataSessionId } from '@/utils/guataSession';
import type { GuataPendingMessage } from '@/utils/guataPendingAction';

export default function GuataExperience({ compact = false, totem = false }: { compact?: boolean; totem?: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation('public');
  const { user } = useAuth();
  const { toast } = useToast();
  const conversation = useGuataConversation();
  const { messages, response, loading, error, send, clear } = conversation;
  const { inputMensagem, setInputMensagem, isGravandoAudio, toggleMicrofone } = useGuataInput();
  const [pending, setPending] = useState<string | null>(null);
  const resumeRef = useRef(conversation.resume);
  resumeRef.current = conversation.resume;
  const onResume = useCallback((prompt: string, _history: string[], restored: GuataPendingMessage[]) => {
    resumeRef.current(restored);
    setPending(prompt);
  }, []);
  useGuataPendingResume(compact ? undefined : user?.id, onResume);

  const enviarMensagem = (message?: string) => {
    const text = message || inputMensagem;
    if (!text.trim() || loading) return;
    void send(text, location.pathname, { userId: user?.id, totem });
    setInputMensagem('');
  };
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); enviarMensagem(); }
  };
  const sentQuery = useRef<string | null>(null);
  useEffect(() => {
    if (compact) return;
    const params = new URLSearchParams(location.search);
    const query = params.get('q');
    if (!query || sentQuery.current === query || loading) return;
    sentQuery.current = query;
    void send(query, location.pathname, { userId: user?.id, totem });
    params.delete('q');
    navigate({ pathname: location.pathname, search: params.toString() }, { replace: true });
  }, [location.search, location.pathname, compact, loading, user?.id, totem, navigate]);

  const enviarFeedback = async (positive: boolean) => {
    const answer = [...messages].reverse().find(message => !message.isUser);
    const question = [...messages].reverse().find(message => message.isUser);
    if (!answer || !question) return;
    try {
      const { guataMLService } = await import('@/services/ai/ml/guataMLService');
      await guataMLService.learnFromFeedback({
        userId: user?.id || 'convidado', sessionId: getGuataSessionId(),
        questionId: answer.id, question: question.text, answer: answer.text,
        rating: positive ? 'positive' : 'negative',
      });
      toast({ title: t('guata.feedback') });
    } catch { toast({ title: t('guata.feedbackError'), variant: 'destructive' }); }
  };
  const chat = <GuataChat mensagens={messages} inputMensagem={inputMensagem} setInputMensagem={setInputMensagem}
    enviarMensagem={enviarMensagem} onClearConversation={() => { clear(); setPending(null); }}
    isGravandoAudio={isGravandoAudio} toggleMicrofone={toggleMicrofone} isLoading={loading}
    isConnected={!error} connectionChecking={false} handleKeyDown={handleKeyDown}
    enviarFeedback={enviarFeedback} onSuggestionClick={enviarMensagem}
    showInlineSuggestions={!messages.some(message => message.isUser) && !loading}
    inlineSuggestionsClassName={compact ? undefined : 'lg:hidden'}
    conversationHistory={messages.map(message => message.text)}
    channelDetails={<GuataChannelDetails response={response} error={error} />} />;
  if (compact) return chat;

  return <div className={`${totem ? 'h-dvh w-full' : 'h-[calc(100dvh-4rem)]'} flex flex-col bg-gradient-to-r from-ms-primary-blue to-ms-pantanal-green overflow-hidden`}
    data-testid={totem ? 'chatguata-container' : 'guata-container'}>
    <main className="flex-1 flex flex-col p-4 md:p-8 min-h-0">
      <div className={`${totem ? 'max-w-7xl' : 'max-w-4xl'} mx-auto flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-8 min-h-0 w-full`}>
        <div className="lg:col-span-2 flex flex-col min-h-0">
          {chat}
          {pending && <div className="mt-3 shrink-0 rounded-lg border border-primary-foreground/20 p-3 text-primary-foreground">
            <p className="mb-2 text-sm">{t('guata.pending')}</p>
            <Button size="sm" disabled={loading} onClick={() => { enviarMensagem(pending); setPending(null); }}>
              <RotateCcw className="mr-2 h-4 w-4" />{t('guata.resume')}
            </Button>
          </div>}
        </div>
        <aside className="hidden lg:flex flex-col min-h-0 overflow-y-auto">
          <SuggestionQuestions variant="sidebar" onSuggestionClick={enviarMensagem} />
        </aside>
      </div>
    </main>
  </div>;
}