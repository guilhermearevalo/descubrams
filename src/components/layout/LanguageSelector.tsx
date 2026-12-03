import { useState } from 'react';
import { Check, ChevronDown, Languages } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { getMainLanguages, SUPPORTED_LANGUAGES, type LanguageCode } from '@/utils/translationHelpers';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface LanguageSelectorProps {
  className?: string;
}

export function LanguageSelector({ className }: LanguageSelectorProps) {
  const { language, changeLanguage, isLoading } = useLanguage();
  const [open, setOpen] = useState(false);
  const languages = getMainLanguages();
  const currentLanguage = SUPPORTED_LANGUAGES.find((item) => item.code === language);
  const currentCode = language.split('-')[0].toUpperCase();

  const handleLanguageChange = async (langCode: LanguageCode) => {
    if (langCode === language || isLoading) return;
    await changeLanguage(langCode);
    setOpen(false);
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            'h-9 min-w-[92px] justify-between gap-2 rounded-full border-ms-primary-blue/20 bg-white px-3 text-ms-primary-blue shadow-sm hover:border-ms-primary-blue/40 hover:bg-ms-primary-blue/5',
            className,
          )}
          disabled={isLoading}
          aria-label={`Idioma atual: ${currentLanguage?.nativeName || 'Português'}. Selecionar idioma`}
          aria-expanded={open}
        >
          <span className="flex items-center gap-2">
            <span className="text-base leading-none" aria-hidden="true">{currentLanguage?.flag || '🌐'}</span>
            <span className="text-xs font-bold tracking-wide">{currentCode}</span>
          </span>
          <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="z-[1200] w-64 rounded-xl p-2 shadow-xl">
        <DropdownMenuLabel className="flex items-center gap-2 px-2 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <Languages className="h-4 w-4" />
          Selecionar idioma
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {languages.map((item) => {
          const selected = item.code === language;
          return (
            <DropdownMenuItem
              key={item.code}
              onClick={() => handleLanguageChange(item.code)}
              className={cn(
                'mt-1 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5',
                selected && 'bg-ms-primary-blue/10 text-ms-primary-blue focus:bg-ms-primary-blue/10 focus:text-ms-primary-blue',
              )}
              aria-current={selected ? 'true' : undefined}
            >
              <span className="text-xl" aria-hidden="true">{item.flag}</span>
              <span className="flex-1">
                <span className="block text-sm font-medium">{item.nativeName}</span>
                <span className="block text-[11px] uppercase text-muted-foreground">{item.code}</span>
              </span>
              {selected && <Check className="h-4 w-4" aria-label="Idioma selecionado" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
