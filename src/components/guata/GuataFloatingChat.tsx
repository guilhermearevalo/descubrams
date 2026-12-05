import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Maximize2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ENV } from '@/config/environment';
import { platformContentService } from '@/services/admin/platformContentService';
import { GuataExperience } from '@/pages/Guata';

const TEASER_TEXT = 'Ficou com dúvida? Converse com o Guatá';

export default function GuataFloatingChat() {
  const [open, setOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(ENV.GUATA.AVATAR_URL);
  const [teaser, setTeaser] = useState<'hidden' | 'message'>('hidden');
  const location = useLocation();
  const launcher = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => { setOpen(false); }, [location.pathname]);

  useEffect(() => {
    const loadAvatar = async () => {
      try {
        const data = await platformContentService.getContent(['guata_avatar_url']);
        const nextUrl = data[0]?.content_value || ENV.GUATA.AVATAR_URL;
        setAvatarUrl((current) => (current === nextUrl ? current : nextUrl));
      } catch {
        setAvatarUrl((current) => (current === ENV.GUATA.AVATAR_URL ? current : ENV.GUATA.AVATAR_URL));
      }
    };
    void loadAvatar();
    const interval = setInterval(loadAvatar, 30000);
    const handleLogoUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ key?: string }>).detail;
      if (detail?.key === 'guata_avatar_url') void loadAvatar();
    };
    window.addEventListener('logo-updated', handleLogoUpdate);
    return () => {
      clearInterval(interval);
      window.removeEventListener('logo-updated', handleLogoUpdate);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => panel.current?.querySelector<HTMLInputElement>('textarea, input:not([type=file])')?.focus(), 100);
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); launcher.current?.focus(); } };
    window.addEventListener('keydown', escape);
    return () => { clearTimeout(timer); window.removeEventListener('keydown', escape); };
  }, [open]);

  useEffect(() => {
    if (open) {
      setTeaser('hidden');
      return;
    }
    let cancelled = false;
    const timers: number[] = [];
    const later = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(() => { if (!cancelled) fn(); }, ms));
    };
    const run = () => {
      later(2800, () => {
        setTeaser('message');
        later(5200, () => {
          setTeaser('hidden');
          later(12000, run);
        });
      });
    };
    run();
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [open, location.pathname]);

  if (location.pathname.includes('/guata')) return null;

  return (
    <div className="fixed bottom-5 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <div ref={panel} role="dialog" aria-label="Conversa com o Guatá" className="w-[min(400px,calc(100vw-2rem))] h-[min(580px,calc(100dvh-7rem))] rounded-lg overflow-hidden shadow-xl bg-ms-primary-blue flex flex-col">
          <div className="flex items-center justify-between px-4 py-2 bg-ms-primary-blue text-primary-foreground">
            <span className="font-semibold">Converse com o Guatá</span>
            <div className="flex gap-1">
              <Button asChild variant="ghost" size="icon" title="Abrir página do Guatá"><Link to="/descubrams/guata" aria-label="Abrir página do Guatá"><Maximize2 className="h-4 w-4" /></Link></Button>
              <Button variant="ghost" size="icon" title="Fechar conversa" aria-label="Fechar conversa" onClick={() => { setOpen(false); launcher.current?.focus(); }}><X className="h-4 w-4" /></Button>
            </div>
          </div>
          <div className="flex-1 min-h-0"><GuataExperience compact /></div>
        </div>
      )}
      {!open && teaser !== 'hidden' && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={TEASER_TEXT}
          className="max-w-[15rem] rounded-2xl rounded-br-md bg-white px-3 py-2 text-left text-sm leading-snug text-gray-800 shadow-lg"
        >
          {TEASER_TEXT}
        </button>
      )}
      <Button ref={launcher} onClick={() => setOpen(value => !value)} aria-label={open ? 'Fechar Guatá' : 'Conversar com o Guatá'} aria-expanded={open} title="Conversar com o Guatá" className="h-14 w-14 p-0 rounded-full border-2 border-background shadow-lg overflow-hidden">
        <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
      </Button>
    </div>
  );
}
