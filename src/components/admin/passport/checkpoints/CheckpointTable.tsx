import { ArrowDown, ArrowUp, Pencil, Printer, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  checkpointCategoryLabel,
  validationModeLabel,
  type CheckpointRecord,
} from './checkpointTypes';

interface CheckpointTableProps {
  checkpoints: CheckpointRecord[];
  busyId: string | null;
  onEdit: (checkpoint: CheckpointRecord) => void;
  onPrint: (checkpoint: CheckpointRecord) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onToggle: (checkpoint: CheckpointRecord) => void;
  onDelete: (checkpoint: CheckpointRecord) => void;
}

export default function CheckpointTable({
  checkpoints, busyId, onEdit, onPrint, onMove, onToggle, onDelete,
}: CheckpointTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead className="w-14 text-center">#</TableHead>
            <TableHead className="min-w-[220px]">Nome</TableHead>
            <TableHead className="min-w-[150px]">Categoria</TableHead>
            <TableHead className="w-24">Raio</TableHead>
            <TableHead className="min-w-[120px]">Modo</TableHead>
            <TableHead className="min-w-[130px]">Código</TableHead>
            <TableHead className="w-24 text-center">Ativo</TableHead>
            <TableHead className="w-[210px] text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {checkpoints.map((checkpoint, index) => (
            <TableRow key={checkpoint.id} className={!(checkpoint.is_active ?? true) ? 'opacity-60' : undefined}>
              <TableCell className="text-center align-middle">
                <Badge variant="outline" className="min-w-8 justify-center font-mono">
                  {checkpoint.order_sequence}
                </Badge>
                {checkpoint.day_number > 1 && (
                  <span className="mt-1 block text-[10px] text-muted-foreground">Dia {checkpoint.day_number}</span>
                )}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-3">
                  {checkpoint.image_url ? (
                    <img src={checkpoint.image_url} alt="" className="h-10 w-12 rounded-md object-cover" />
                  ) : (
                    <div className="flex h-10 w-12 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">MS</div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-medium">{checkpoint.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{checkpoint.address || checkpoint.slug || 'Sem endereço cadastrado'}</p>
                  </div>
                </div>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">{checkpointCategoryLabel(checkpoint.category)}</TableCell>
              <TableCell className="whitespace-nowrap text-sm">{checkpoint.geofence_radius || 100} m</TableCell>
              <TableCell><Badge variant="secondary">{validationModeLabel(checkpoint.validation_mode)}</Badge></TableCell>
              <TableCell>
                {checkpoint.partner_code ? (
                  <code className="rounded bg-muted px-2 py-1 text-xs">{checkpoint.partner_code}</code>
                ) : <span className="text-xs text-muted-foreground">—</span>}
              </TableCell>
              <TableCell className="text-center">
                <Switch
                  checked={checkpoint.is_active ?? true}
                  onCheckedChange={() => onToggle(checkpoint)}
                  disabled={Boolean(busyId)}
                  aria-label={`${(checkpoint.is_active ?? true) ? 'Desativar' : 'Ativar'} ${checkpoint.name}`}
                />
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon" onClick={() => onMove(index, -1)} disabled={index === 0 || Boolean(busyId)} title="Mover para cima" aria-label={`Mover ${checkpoint.name} para cima`}><ArrowUp className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => onMove(index, 1)} disabled={index === checkpoints.length - 1 || Boolean(busyId)} title="Mover para baixo" aria-label={`Mover ${checkpoint.name} para baixo`}><ArrowDown className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => onEdit(checkpoint)} disabled={Boolean(busyId)} title="Editar checkpoint" aria-label={`Editar ${checkpoint.name}`}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => onPrint(checkpoint)} title="Gerar placa com QR Code" aria-label={`Imprimir placa de ${checkpoint.name}`}><Printer className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => onDelete(checkpoint)} disabled={Boolean(busyId)} title="Excluir checkpoint" aria-label={`Excluir ${checkpoint.name}`} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
