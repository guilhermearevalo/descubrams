import type { CheckpointFormData } from './checkpointTypes';

// Shared by the editor and persistence layer; check-in still validates on the server.
export function validateCheckpointForm(form: CheckpointFormData): string | null {
  if (!form.name?.trim()) return 'Informe o nome do checkpoint.';
  const mode = form.validation_mode || 'geofence';
  if (['geofence', 'mixed'].includes(mode) &&
    (form.latitude == null || form.longitude == null)) {
    return 'Selecione a localização no mapa para usar a validação por GPS.';
  }
  if (['code', 'mixed'].includes(mode)) {
    if (!form.partner_id) return 'Selecione o parceiro responsável pelo código.';
    if (!form.partner_code?.trim()) return 'Informe ou gere o código de contingência.';
  }
  return null;
}