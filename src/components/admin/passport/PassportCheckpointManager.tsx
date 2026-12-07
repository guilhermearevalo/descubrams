import { useState } from 'react';
import { Loader2, MapPin, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PassportCodesGuide from './PassportCodesGuide';
import CheckpointTable from './checkpoints/CheckpointTable';
import CheckpointEditModal from './checkpoints/CheckpointEditModal';
import CheckpointPrintSignModal from './checkpoints/CheckpointPrintSignModal';
import { usePassportCheckpoints } from './checkpoints/usePassportCheckpoints';
import type { CheckpointRecord } from './checkpoints/checkpointTypes';

export default function PassportCheckpointManager() {
  const data = usePassportCheckpoints();
  const [editor, setEditor] = useState<{ checkpoint: CheckpointRecord | null } | null>(null);
  const [printing, setPrinting] = useState<CheckpointRecord | null>(null);
  const routeName = data.routes.find((route) => route.id === data.selectedRouteId)?.name || '';
  const nextOrder = Math.max(0, ...data.checkpoints.map((checkpoint) => checkpoint.order_sequence)) + 1;

  const selectRoute = (id: string) => {
    setEditor(null);
    setPrinting(null);
    data.setSelectedRouteId(id);
  };

  return (
    <section className="min-w-0 space-y-6">
      <PassportCodesGuide variant="checkpoint" />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">Gerenciar checkpoints</h2>
        <Button disabled={!data.selectedRouteId || data.loadingCheckpoints || Boolean(data.busyId)} onClick={() => setEditor({ checkpoint: null })}>
          <Plus className="mr-2 h-4 w-4" />Novo checkpoint
        </Button>
      </header>
      <div className="max-w-lg space-y-2">
        <Label htmlFor="checkpoint-route">Selecione uma rota</Label>
        <Select value={data.selectedRouteId} onValueChange={selectRoute} disabled={data.loadingRoutes || Boolean(data.busyId)}>
          <SelectTrigger id="checkpoint-route"><SelectValue placeholder={data.loadingRoutes ? 'Carregando rotas…' : 'Selecione uma rota'} /></SelectTrigger>
          <SelectContent>{data.routes.map((route) => <SelectItem key={route.id} value={route.id}>{route.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {data.loadingCheckpoints ? (
        <div role="status" className="flex items-center justify-center gap-2 py-12 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Carregando checkpoints…</div>
      ) : data.selectedRouteId && data.checkpoints.length > 0 ? (
        <CheckpointTable checkpoints={data.checkpoints} busyId={data.busyId}
          onEdit={(checkpoint) => setEditor({ checkpoint })} onPrint={setPrinting}
          onMove={(index, direction) => void data.moveCheckpoint(index, direction)}
          onToggle={(checkpoint) => void data.toggleCheckpoint(checkpoint)}
          onDelete={(checkpoint) => void data.deleteCheckpoint(checkpoint)} />
      ) : (
        <div className="flex flex-col items-center gap-3 border-y py-12 text-center text-muted-foreground">
          <MapPin className="h-8 w-8" />
          <p>{data.selectedRouteId ? 'Nenhum checkpoint cadastrado nesta rota.' : 'Selecione uma rota para ver seus checkpoints.'}</p>
        </div>
      )}
      {editor && <CheckpointEditModal key={`${data.selectedRouteId}-${editor.checkpoint?.id || 'new'}`}
        checkpoint={editor.checkpoint} routeId={data.selectedRouteId} nextOrder={nextOrder}
        partners={data.partners} onClose={() => setEditor(null)}
        onSave={data.saveCheckpoint} onGenerateCode={data.generatePartnerCode} />}
      {printing && <CheckpointPrintSignModal checkpoint={printing} routeName={routeName} onClose={() => setPrinting(null)} />}
    </section>
  );
}
