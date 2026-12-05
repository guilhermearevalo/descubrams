import React, { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import GuataHeader from "@/components/guata/GuataHeader";
import GuataChat from "@/components/guata/GuataChat";
import { useGuataInput } from "@/hooks/useGuataInput";
import { useGuataConversation } from "@/hooks/useGuataConversation";
import SuggestionQuestions from "@/components/guata/SuggestionQuestions";
import GuataChannelDetails from "@/components/guata/GuataChannelDetails";
import UniversalLayout from "@/components/layout/UniversalLayout";

export function GuataExperience({ compact = false }: { compact?: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { messages: mensagens, response, loading: isLoading, error, send, clear: handleLimparConversa } = useGuataConversation();
  const { inputMensagem, setInputMensagem, isGravandoAudio, toggleMicrofone } = useGuataInput();
  const conversationHistory = mensagens.map(m => m.text);
  const enviarMensagem = (message?: string) => {
    const text = message || inputMensagem;
    if (!text.trim() || isLoading) return;
    void send(text, location.pathname);
    setInputMensagem("");
  };
  const handleSuggestionClick = (message: string) => enviarMensagem(message);
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); enviarMensagem(); }
  };
  const enviarFeedback = () => undefined;
  const isConnected = !error;
  const connectionChecking = false;
  const sentQuery = useRef<string | null>(null);
  useEffect(() => {
    if (compact) return;
    const params = new URLSearchParams(location.search);
    const query = params.get('q');
    if (!query || sentQuery.current === query) return;
    sentQuery.current = query;
    void send(query, location.pathname);
    params.delete('q');
    navigate({ pathname: location.pathname, search: params.toString() }, { replace: true });
  }, [location.search, location.pathname, compact]);
  if (compact) return <GuataChat mensagens={mensagens} inputMensagem={inputMensagem} setInputMensagem={setInputMensagem}
    enviarMensagem={enviarMensagem} onClearConversation={handleLimparConversa} isGravandoAudio={isGravandoAudio}
    toggleMicrofone={toggleMicrofone} isLoading={isLoading} isConnected={isConnected} connectionChecking={false}
    handleKeyDown={handleKeyDown} enviarFeedback={enviarFeedback} onSuggestionClick={handleSuggestionClick}
    showInlineSuggestions={mensagens.length === 0} conversationHistory={conversationHistory}
    channelDetails={<GuataChannelDetails response={response} loading={isLoading} error={error} />} />;
  // Interface principal do Guatá
  return (
    <React.Fragment>
      <div 
        className="h-[calc(100vh-4rem)] flex flex-col bg-gradient-to-r from-ms-primary-blue to-ms-pantanal-green overflow-hidden"
        data-testid="guata-container"
      >
        <main className="flex-1 flex flex-col py-4 md:py-8 min-h-0">
          <div className="ms-container max-w-4xl mx-auto flex-1 flex flex-col min-h-0 w-full">
            <div className="flex-shrink-0">
              <GuataHeader 
                onClearConversation={handleLimparConversa}
                mensagens={mensagens}
              />
            </div>
            
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-8 mt-4 md:mt-8 min-h-0">
              <div className="lg:col-span-2 flex flex-col min-h-0 h-full">
                <GuataChat
                  mensagens={mensagens}
                  inputMensagem={inputMensagem}
                  setInputMensagem={setInputMensagem}
                  enviarMensagem={enviarMensagem}
                  onClearConversation={handleLimparConversa}
                  isGravandoAudio={isGravandoAudio}
                  toggleMicrofone={toggleMicrofone}
                  isLoading={isLoading}
                  isConnected={isConnected}
                  connectionChecking={connectionChecking}
                  handleKeyDown={handleKeyDown}
                  enviarFeedback={enviarFeedback}
                  onSuggestionClick={handleSuggestionClick}
                  showInlineSuggestions={mensagens.filter((m) => m.isUser).length === 0 && !isLoading}
                  conversationHistory={conversationHistory}
                  channelDetails={<GuataChannelDetails response={response} loading={isLoading} error={error} />}
                />
              </div>
                )}
              </div>

              {/* Coluna lateral de sugestões (desktop apenas) */}
              <div className="hidden lg:flex flex-col min-h-0 h-full">
                <SuggestionQuestions
                  variant="sidebar"
                  onSuggestionClick={handleSuggestionClick}
                />
              </div>
            </div>
          </div>
        </main>
      </div>
    </React.Fragment>
  );
};


export default function Guata() { return <UniversalLayout><GuataExperience /></UniversalLayout>; }
