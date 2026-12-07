import { useRef, useState } from 'react';
import QRCode from 'react-qr-code';
import { ExternalLink, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { checkpointInfoPath, checkpointInfoUrl } from '@/lib/checkpointLinks';
import type { CheckpointRecord } from './checkpointTypes';

interface Props { checkpoint: CheckpointRecord; routeName: string; onClose: () => void }

export default function CheckpointPrintSignModal({ checkpoint, routeName, onClose }: Props) {
  const sign = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const value = checkpointInfoUrl(checkpoint.route_id, checkpoint.id);

  const print = () => {
    if (!sign.current) return;
    const frame = document.createElement('iframe');
    frame.className = 'checkpoint-print-frame';
    frame.title = 'Impressão da placa';
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    const view = frame.contentWindow;
    if (!doc || !view) { frame.remove(); setError('Não foi possível abrir a impressão.'); return; }
    // Clone DOM nodes instead of interpolating saved content into HTML.
    document.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => doc.head.appendChild(node.cloneNode(true)));
    const style = doc.createElement('style');
    style.textContent = '@page { size: A4 portrait; margin: 15mm; } body { margin: 0; } .checkpoint-sign { width: 100%; min-height: 250mm; border: none; box-shadow: none; }';
    doc.head.appendChild(style);
    doc.body.appendChild(sign.current.cloneNode(true));
    doc.title = `Placa - ${checkpoint.name}`;
    const cleanup = () => frame.remove();
    view.addEventListener('afterprint', cleanup, { once: true });
    const images = Array.from(doc.images).map((image) => image.decode().catch(() => undefined));
    const styles = Array.from(doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')).map((link) =>
      link.sheet ? Promise.resolve() : new Promise<void>((resolve) => { link.onload = () => resolve(); link.onerror = () => resolve(); }));
    void Promise.all([...images, ...styles, doc.fonts.ready]).then(() => {
      view.focus();
      view.print();
      // Some browsers do not dispatch afterprint for an iframe.
      window.setTimeout(cleanup, 60_000);
    });
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto">
        <DialogHeader><DialogTitle>Placa com QR Code</DialogTitle><DialogDescription>{routeName}</DialogDescription></DialogHeader>
        <div ref={sign} className="checkpoint-sign">
          <p className="checkpoint-sign-brand">Descubra Mato Grosso do Sul</p>
          <p className="text-sm font-medium text-muted-foreground">Passaporte Digital</p>
          {checkpoint.image_url && <img src={checkpoint.image_url} alt={checkpoint.name} className="mt-6 aspect-[16/9] w-full rounded-lg object-cover" />}
          <h2 className="mt-6 break-words text-3xl font-bold">{checkpoint.name}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{routeName}</p>
          <div className="checkpoint-sign-qr"><QRCode value={value} size={192} className="h-auto w-full" /></div>
          <p className="text-lg font-semibold">Conheça a história deste lugar</p>
          <p className="mt-1 text-sm text-muted-foreground">Leia o QR Code e abra seu Passaporte Digital.</p>
          <p className="mt-6 break-all text-xs text-muted-foreground">{value}</p>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter className="gap-2">
          <Button variant="outline" asChild><a href={checkpointInfoPath(checkpoint.route_id, checkpoint.id)} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Abrir página</a></Button>
          <Button onClick={print}><Printer className="mr-2 h-4 w-4" />Imprimir / Salvar PDF</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}