import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { CheckpointFormData } from './checkpointTypes';

interface Props { form: CheckpointFormData; onChange: (patch: Partial<CheckpointFormData>) => void }

export default function CheckpointContentFields({ form, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><Label>Endereço</Label><Input value={form.address || ''} onChange={(e) => onChange({ address: e.target.value })} /></div>
        <div className="space-y-2"><Label>Horários de funcionamento</Label><Input value={form.opening_hours || ''} onChange={(e) => onChange({ opening_hours: e.target.value })} placeholder="Ex.: Terça a domingo, 8h às 17h" /></div>
        <div className="space-y-2"><Label>Telefone</Label><Input value={form.phone || ''} onChange={(e) => onChange({ phone: e.target.value })} /></div>
        <div className="space-y-2"><Label>Instagram</Label><Input type="url" value={form.instagram_url || ''} onChange={(e) => onChange({ instagram_url: e.target.value })} placeholder="https://instagram.com/..." /></div>
        <div className="space-y-2"><Label>Site</Label><Input type="url" value={form.website_url || ''} onChange={(e) => onChange({ website_url: e.target.value })} placeholder="https://..." /></div>
        <div className="space-y-2"><Label>URL do vídeo</Label><Input type="url" value={form.video_url || ''} onChange={(e) => onChange({ video_url: e.target.value })} placeholder="YouTube, Vimeo ou vídeo HTTPS" /></div>
      </div>

      <div className="space-y-4 rounded-xl border p-4">
        <h3 className="font-semibold">Descrição do atrativo</h3>
        <div className="space-y-2"><Label>Português</Label><Textarea rows={3} value={form.description || ''} onChange={(e) => onChange({ description: e.target.value })} /></div>
        <div className="space-y-2"><Label>Inglês</Label><Textarea rows={3} value={form.description_en || ''} onChange={(e) => onChange({ description_en: e.target.value })} /></div>
        <div className="space-y-2"><Label>Espanhol</Label><Textarea rows={3} value={form.description_es || ''} onChange={(e) => onChange({ description_es: e.target.value })} /></div>
      </div>

      <div className="space-y-4 rounded-xl border p-4">
        <div><h3 className="font-semibold">História e curiosidades</h3><p className="text-sm text-muted-foreground">Esse conteúdo aparece na página aberta pelo QR Code da placa. O preenchimento é opcional.</p></div>
        <div className="space-y-2"><Label>Português</Label><Textarea rows={4} value={form.history || ''} onChange={(e) => onChange({ history: e.target.value })} /></div>
        <div className="space-y-2"><Label>Inglês</Label><Textarea rows={4} value={form.history_en || ''} onChange={(e) => onChange({ history_en: e.target.value })} /></div>
        <div className="space-y-2"><Label>Espanhol</Label><Textarea rows={4} value={form.history_es || ''} onChange={(e) => onChange({ history_es: e.target.value })} /></div>
      </div>
    </div>
  );
}
