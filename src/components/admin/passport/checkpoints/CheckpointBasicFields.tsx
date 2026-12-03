import { Dices } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { CHECKPOINT_CATEGORIES, slugifyCheckpoint, type CheckpointFormData, type ValidationMode } from './checkpointTypes';

interface Partner { id: string; name: string; contact_email?: string | null }
interface Props {
  form: CheckpointFormData;
  partners: Partner[];
  onChange: (patch: Partial<CheckpointFormData>) => void;
  onGenerateCode: () => void;
}

export default function CheckpointBasicFields({ form, partners, onChange, onGenerateCode }: Props) {
  const needsCode = form.validation_mode === 'code' || form.validation_mode === 'mixed';
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="checkpoint-name">Nome *</Label><Input id="checkpoint-name" value={form.name} onChange={(e) => onChange({ name: e.target.value, slug: form.slug || slugifyCheckpoint(e.target.value) })} placeholder="Ex.: Parque das Nações Indígenas" /></div>
        <div className="space-y-2"><Label htmlFor="checkpoint-slug">Slug (URL)</Label><Input id="checkpoint-slug" value={form.slug || ''} onChange={(e) => onChange({ slug: slugifyCheckpoint(e.target.value) })} placeholder="parque-das-nacoes-indigenas" /></div>
        <div className="space-y-2"><Label>Nome em inglês</Label><Input value={form.name_en || ''} onChange={(e) => onChange({ name_en: e.target.value })} /></div>
        <div className="space-y-2"><Label>Nome em espanhol</Label><Input value={form.name_es || ''} onChange={(e) => onChange({ name_es: e.target.value })} /></div>
        <div className="space-y-2"><Label>Categoria</Label><Select value={form.category || 'attraction'} onValueChange={(category) => onChange({ category })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CHECKPOINT_CATEGORIES.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label>Modo de validação</Label><Select value={form.validation_mode || 'geofence'} onValueChange={(validation_mode: ValidationMode) => onChange({ validation_mode })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="geofence">Somente GPS</SelectItem><SelectItem value="code">Somente código</SelectItem><SelectItem value="mixed">GPS + código</SelectItem></SelectContent></Select></div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2"><Label>Dia do roteiro</Label><Input type="number" min={1} value={form.day_number} onChange={(e) => onChange({ day_number: Number(e.target.value) || 1 })} /></div>
        <div className="space-y-2"><Label>Ordem</Label><Input type="number" min={1} value={form.order_sequence} onChange={(e) => onChange({ order_sequence: Number(e.target.value) || 1 })} /></div>
        <div className="space-y-2"><Label>Fragmento do carimbo</Label><Input type="number" min={1} value={form.stamp_fragment_number || ''} onChange={(e) => onChange({ stamp_fragment_number: e.target.value ? Number(e.target.value) : null })} /></div>
        <div className="space-y-2"><Label>Pontos no ranking</Label><Input type="number" min={0} max={1000} value={form.points_reward || 10} onChange={(e) => onChange({ points_reward: Number(e.target.value) || 0 })} /></div>
      </div>

      {needsCode && (
        <div className="grid gap-4 rounded-xl border bg-muted/30 p-4 md:grid-cols-2">
          <div className="space-y-2"><Label>Parceiro responsável *</Label><Select value={form.partner_id || ''} onValueChange={(partner_id) => onChange({ partner_id })}><SelectTrigger><SelectValue placeholder="Selecione um parceiro" /></SelectTrigger><SelectContent>{partners.map((partner) => <SelectItem key={partner.id} value={partner.id}>{partner.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label>Código de contingência *</Label><div className="flex gap-2"><Input value={form.partner_code || ''} onChange={(e) => onChange({ partner_code: e.target.value.toUpperCase() })} placeholder="MS-0000" maxLength={20} /><Button type="button" variant="outline" onClick={onGenerateCode}><Dices className="mr-2 h-4 w-4" />Gerar</Button></div><p className="text-xs text-muted-foreground">O parceiro informa este código ao turista. Ele não é o QR da recompensa.</p></div>
        </div>
      )}

      <div className="flex items-center justify-between rounded-xl border p-4">
        <div><Label htmlFor="checkpoint-active">Checkpoint ativo</Label><p className="text-xs text-muted-foreground">Quando desligado, o ponto deixa de aparecer para novos check-ins.</p></div>
        <Switch id="checkpoint-active" checked={form.is_active ?? true} onCheckedChange={(is_active) => onChange({ is_active })} />
      </div>
    </div>
  );
}
