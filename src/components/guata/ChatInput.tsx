
import React, { useRef, useState } from "react";
import { Send, Mic, MicOff, Loader2, Trash2, Paperclip } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { uploadEventLogo } from "@/utils/uploadEventImage";
import { securityService } from "@/services/securityService";

const UPLOAD_MAX_PER_WINDOW = 8;
const UPLOAD_WINDOW_MINUTES = 30;
interface ChatInputProps {
  inputMensagem: string;
  setInputMensagem: (message: string) => void;
  enviarMensagem: (message?: string) => void;
  toggleMicrofone: () => void;
  isGravandoAudio: boolean;
  isLoading: boolean;
  handleKeyDown: (e: React.KeyboardEvent) => void;
  onClearConversation?: () => void; // Tornar opcional para fallback
  mensagens: unknown[];
}

const ChatInput = ({
  inputMensagem,
  setInputMensagem,
  enviarMensagem,
  toggleMicrofone,
  isGravandoAudio,
  isLoading,
  handleKeyDown,
  onClearConversation = () => {}, // Definir valor padrão
  mensagens
}: ChatInputProps) => {
  const { toast } = useToast();
  const { t } = useTranslation("public");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleAttachClick = () => {
    if (isLoading || isUploading) return;
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Permite reenviar o mesmo arquivo depois
    e.target.value = "";
    if (!file) return;

    const allowed = await securityService.checkRateLimit(
      "guata_chat",
      "image_upload",
      UPLOAD_MAX_PER_WINDOW,
      UPLOAD_WINDOW_MINUTES,
    );
    if (!allowed) {
      toast({
        title: "Muitos envios de imagem",
        description: `Aguarde alguns minutos antes de enviar outra imagem.`,
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    try {
      const { url, error } = await uploadEventLogo(file);
      if (error || !url) {
        toast({
          title: "Não foi possível anexar a imagem",
          description: error ?? "Tente novamente.",
          variant: "destructive",
        });
        return;
      }
      const typed = inputMensagem.trim();
      const imageTag = `[imagem enviada pelo usuário: ${url}]`;
      enviarMensagem(typed ? `${typed}\n\n${imageTag}` : imageTag);
      setInputMensagem("");
    } catch (err) {
      toast({
        title: "Erro ao enviar imagem",
        description: err instanceof Error ? err.message : "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="border-t p-4 border-primary-foreground/20">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleFileSelected}
      />
      <div className="flex items-center space-x-2">
        <Button 
          variant="ghost"
          size="icon"
          title={t(isGravandoAudio ? "guata.stopMic" : "guata.mic")}
          aria-label={t(isGravandoAudio ? "guata.stopMic" : "guata.mic")}
          onClick={toggleMicrofone}
          className={cn(
            "p-2 rounded-full transition-all",
            isGravandoAudio 
              ? "bg-destructive text-destructive-foreground" 
              : "bg-primary-foreground/10 text-primary-foreground/80 hover:bg-primary-foreground/20"
          )}
          disabled={isLoading}
        >
          {isGravandoAudio ? <MicOff size={20} /> : <Mic size={20} />}
        </Button>
        <Button
          onClick={handleAttachClick}
          className={cn(
            "p-2 rounded-full transition-all bg-primary-foreground/10 text-primary-foreground/80 hover:bg-primary-foreground/20",
            (isLoading || isUploading) && "opacity-50 cursor-not-allowed"
          )}
          disabled={isLoading || isUploading}
          title={t("guata.attach")}
          aria-label={t("guata.attach")}
        >
          {isUploading ? <Loader2 size={20} className="animate-spin" /> : <Paperclip size={20} />}
        </Button>
        <motion.div 
          className="flex-grow relative"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <input
            type="text"
            aria-label={t("guata.placeholder")}
            placeholder={
              isGravandoAudio
                ? t("guata.listening")
                : t("guata.placeholder")
            }
            className={cn(
              "w-full bg-primary-foreground/10 text-primary-foreground placeholder:text-primary-foreground/60 rounded-full px-4 py-2 pr-10",
              "focus:outline-none focus:ring-2 focus:ring-ms-guavira-purple focus:bg-primary-foreground/20",
              "transition-all duration-300",
              isLoading && "opacity-70"
            )}
            value={inputMensagem}
            onChange={(e) => setInputMensagem(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
          />
        </motion.div>
        <motion.div whileTap={{ scale: 0.9 }}>
          <Button 
            onClick={(e) => {
              e.preventDefault();
              enviarMensagem();
              setInputMensagem(""); // Limpar o campo após enviar
            }}
            className={cn(
              "bg-ms-guavira-purple text-primary-foreground p-2 rounded-full",
              "hover:bg-ms-guavira-purple/90 disabled:opacity-50 disabled:cursor-not-allowed",
              "transition-all duration-300"
            )}
            disabled={isLoading || inputMensagem.trim() === ""}
            title={t("guata.send")}
            aria-label={t("guata.send")}
            size="icon"
          >
            {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
          </Button>
        </motion.div>
      </div>
      <div className="flex items-center justify-between mt-2 px-2">
        {mensagens.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onClearConversation();
              }}
              className="flex items-center space-x-2 text-primary-foreground/80 hover:bg-destructive/20 hover:text-destructive-foreground transition-all duration-300"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t("guata.clear")}</span>
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default ChatInput;
