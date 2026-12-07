import { useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { readError } from '@/lib/readError';
import CheckpointBasicFields from './CheckpointBasicFields';
import CheckpointLocationFields from './CheckpointLocationFields';
import CheckpointCoverField from './CheckpointCoverField';
import CheckpointContentFields from './CheckpointContentFields';
import { uploadCheckpointCover } from './checkpointImageUpload';
import { validateCheckpointForm } from './checkpointValidation';
import { checkpointToForm, createEmptyCheckpoint, type CheckpointFormData, type CheckpointRecord } from './checkpointTypes';

interface Props {
  checkpoint: CheckpointRecord | null;
  routeId: string;
  nextOrder: number;
  partners: { id: string; name: string }[];
  onClose: () => void;
  onSave: (form: CheckpointFormData, id?: string) => Promise<void>;
  onGenerateCode: () => Promise<string>;
}

// The parent remounts this editor for each checkpoint, avoiding stale drafts.
export default function CheckpointEditModal({ checkpoint, routeId, nextOrder, partners, onClose, onSave, onGenerateCode }: Props) {
  const [form, setForm] = useState(() => checkpoint ? checkpointToForm(checkpoint) : createEmptyCheckpoint(nextOrder));
  const [cover, setCover] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const change = (patch: Partial<CheckpointFormData>) => setForm((current) => ({ ...current, ...patch }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const validationError = validateCheckpointForm(form);
    if (validationError) { setError(validationError); return; }
    setSaving(true);
    setError(null);
    try {
      let payload = form;
      if (cover) {
        const image_url = await uploadCheckpointCover(cover, routeId);
        payload = { ...form, image_url };
        change({ image_url });
        setCover(null);
      }
      await onSave(payload, checkpoint?.id);
      onClose();
    } catch (cause) {
      setError(readError(cause));
    } finally {
      setSaving(false);
    }
  };

  const generateCode = async () => {
    if (generating) return;
    setGenerating(true);
    try { change({ partner_code: await onGenerateCode() }); }
    catch (cause) { setError(readError(cause)); }
    finally { setGenerating(false); }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="max-h-[90dvh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{checkpoint ? 'Editar checkpoint' : 'Novo checkpoint'}</DialogTitle>
          <DialogDescription>{checkpoint?.name || 'Passaporte Digital · Descubra Mato Grosso do Sul'}</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-6">
          <fieldset disabled={saving || generating} className="min-w-0 space-y-6">
            <CheckpointBasicFields form={form} partners={partners} onChange={change} onGenerateCode={() => void generateCode()} />
            <CheckpointLocationFields form={form} onChange={change} />
            <CheckpointCoverField imageUrl={form.image_url} onChange={(file, remove) => { setCover(file); if (remove) change({ image_url: null }); }} />
            <CheckpointContentFields form={form} onChange={change} />
            <div className="flex flex-wrap gap-6 border-t pt-4">
              <div className="flex items-center gap-2"><Switch id="checkpoint-photo" checked={form.requires_photo ?? false} onCheckedChange={(requires_photo) => change({ requires_photo })} /><Label htmlFor="checkpoint-photo">Exigir foto no check-in</Label></div>
              <div className="flex items-center gap-2"><Switch id="checkpoint-mandatory" checked={form.is_mandatory ?? true} onCheckedChange={(is_mandatory) => change({ is_mandatory })} /><Label htmlFor="checkpoint-mandatory">Ponto obrigatório</Label></div>
            </div>
          </fieldset>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={saving || generating}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}{saving ? 'Salvando…' : 'Salvar checkpoint'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}