
import React, { useEffect, useState } from "react";
import { platformContentService } from "@/services/admin/platformContentService";
import {
  GUATA_DEFAULT_SUGGESTION_QUESTIONS,
  GUATA_TRANSACTIONAL_SUGGESTION,
  mergeGuataSuggestionQuestions,
} from "@/components/guata/guataSuggestionDefaults";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SuggestionQuestionsProps {
  onSuggestionClick: (suggestion: string) => void;
  suggestionsOverride?: string[];
  /**
   * sidebar: grade vertical (desktop, coluna lateral).
   * carousel: chips horizontais com scroll lateral (legado).
   * inline: grade 2x3 dentro do painel do chat (mobile/totem).
   */
  variant?: "sidebar" | "carousel" | "inline";
}

function parseSuggestionJson(raw: string | null | undefined): string[] {
  if (!raw || !String(raw).trim()) return [];
  try {
    const parsed = JSON.parse(String(raw));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((x) => (typeof x === "string" ? x.trim() : String(x).trim()))
      .filter(Boolean);
  } catch {
    return [];
  }
}

const SuggestionQuestions = ({
  onSuggestionClick,
  suggestionsOverride,
  variant = "sidebar",
}: SuggestionQuestionsProps) => {
  const { t } = useTranslation("public");
  const hasOverride = Array.isArray(suggestionsOverride) && suggestionsOverride.length > 0;
  const [items, setItems] = useState<string[]>(
    hasOverride
      ? mergeGuataSuggestionQuestions(suggestionsOverride)
      : GUATA_DEFAULT_SUGGESTION_QUESTIONS
  );
  const [loading, setLoading] = useState(!hasOverride);

  useEffect(() => {
    if (hasOverride) {
      setItems(mergeGuataSuggestionQuestions(suggestionsOverride));
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const rows = await platformContentService.getContent(["guata_chat_suggestion_questions"]);
        const row = rows.find((r) => r.content_key === "guata_chat_suggestion_questions");
        const fromDb = parseSuggestionJson(row?.content_value ?? null);
        if (!cancelled) {
          const base = fromDb.length > 0 ? fromDb : GUATA_DEFAULT_SUGGESTION_QUESTIONS;
          setItems(mergeGuataSuggestionQuestions(base));
        }
      } catch {
        if (!cancelled) setItems(mergeGuataSuggestionQuestions(GUATA_DEFAULT_SUGGESTION_QUESTIONS));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hasOverride, suggestionsOverride]);

  if (loading) {
    if (variant === "inline") {
      return (
        <div className="w-full animate-pulse">
          <div className="h-3 w-40 bg-primary-foreground/20 rounded mb-2" />
          <div className="grid grid-cols-2 gap-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-primary-foreground/20" />
            ))}
          </div>
        </div>
      );
    }
    if (variant === "carousel") {
      return (
        <div className="w-full overflow-x-auto scrollbar-none">
          <div className="flex gap-2 px-1 py-2 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-9 w-48 flex-shrink-0 rounded-full bg-primary-foreground/20" />
            ))}
          </div>
        </div>
      );
    }
    return (
      <div className="max-w-3xl mx-auto mt-8">
        <h3 className="text-xl font-semibold text-primary-foreground mb-4">{t("guata.suggestions")}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 bg-primary-foreground/20 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  const localizedItems = items.map(text => {
    const index = GUATA_DEFAULT_SUGGESTION_QUESTIONS.indexOf(text);
    return index >= 0 ? t(`guata.question${index}`) : text;
  });

  if (items.length === 0) {
    return null;
  }

  if (variant === "carousel") {
    return (
      <div
        className="w-full overflow-x-auto overscroll-x-contain snap-x snap-mandatory scrollbar-none"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        aria-label={t("guata.suggestions")}
      >
        <style>{`
          .guata-chip-carousel::-webkit-scrollbar { display: none; }
        `}</style>
        <div className="guata-chip-carousel flex gap-2 px-1 py-2 w-max">
          {localizedItems.map((text, idx) => (
            <Button variant="ghost"
              key={`${idx}-${text.slice(0, 24)}`}
              type="button"
              onClick={() => onSuggestionClick(text)}
              className={cn(
                "snap-start flex-shrink-0 max-w-[18rem]",
                "rounded-full border border-primary-foreground/30 bg-primary-foreground/10 backdrop-blur",
                "px-4 py-2 text-sm text-primary-foreground whitespace-nowrap",
                "hover:bg-primary-foreground/20 hover:border-primary-foreground/50 active:scale-95",
                "transition-all h-auto"
              )}
            >
              {text}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "inline") {
    const displayItems = localizedItems.slice(0, 6);
    return (
      <div className="w-full max-w-md mx-auto text-center" aria-label={t("guata.suggestions")}>
        <p className="text-xs text-primary-foreground/80 mb-2">{t("guata.suggestions")}</p>
        <div className="grid grid-cols-2 gap-2 justify-items-stretch">
          {displayItems.map((text, idx) => (
            <Button variant="ghost"
              key={`${idx}-${text.slice(0, 24)}`}
              type="button"
              onClick={() => onSuggestionClick(text)}
              className={cn(
                "w-full rounded-lg border border-primary-foreground/20 bg-primary-foreground/10 backdrop-blur",
                "px-3 py-2.5 text-sm text-primary-foreground text-center leading-snug break-words",
                "flex items-center justify-center",
                "hover:bg-primary-foreground/20 hover:border-primary-foreground/40 active:scale-[0.98]",
                "transition-all min-h-[3rem] h-auto whitespace-normal"
              )}
            >
              {text}
            </Button>
          ))}
        </div>
      </div>
    );
  }


  return (
    <div className="max-w-3xl mx-auto mt-8">
      <h3 className="text-xl font-semibold text-primary-foreground mb-4">{t("guata.suggestions")}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {localizedItems.map((text, idx) => (
          <Button variant="ghost"
            key={`${idx}-${text.slice(0, 24)}`}
            type="button"
            className="h-auto whitespace-normal bg-card p-3 rounded-lg shadow-sm hover:shadow-md text-left text-card-foreground transition-all hover:bg-ms-guavira-purple/5"
            onClick={() => onSuggestionClick(text)}
          >
            &quot;{text}&quot;
          </Button>
        ))}
      </div>
    </div>
  );
};

export default SuggestionQuestions;
