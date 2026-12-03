import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { readError } from '@/lib/readError';
import {
  checkpointToPayload,
  type CheckpointFormData,
  type CheckpointRecord,
} from './checkpointTypes';

interface RouteOption { id: string; name: string }
interface PartnerOption { id: string; name: string; contact_email?: string | null }

export function usePassportCheckpoints() {
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [partners, setPartners] = useState<PartnerOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [checkpoints, setCheckpoints] = useState<CheckpointRecord[]>([]);
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [loadingCheckpoints, setLoadingCheckpoints] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const { toast } = useToast();

  const showError = useCallback((title: string, error: unknown) => {
    console.error(title, error);
    toast({ title, description: readError(error), variant: 'destructive' });
  }, [toast]);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [routesResult, partnersResult] = await Promise.all([
          supabase.from('routes').select('id, name').eq('is_active', true).order('name'),
          supabase.from('institutional_partners').select('id, name, contact_email').order('name'),
        ]);
        if (routesResult.error) throw routesResult.error;
        setRoutes(routesResult.data || []);
        if (!partnersResult.error) setPartners(partnersResult.data || []);
      } catch (error) {
        showError('Erro ao carregar rotas', error);
      } finally {
        setLoadingRoutes(false);
      }
    };
    void loadInitialData();
  }, [showError]);

  const loadCheckpoints = useCallback(async () => {
    if (!selectedRouteId) {
      setCheckpoints([]);
      return;
    }
    setLoadingCheckpoints(true);
    try {
      const { data, error } = await supabase
        .from('route_checkpoints')
        .select('*')
        .eq('route_id', selectedRouteId)
        .order('day_number')
        .order('order_sequence');
      if (error) throw error;
      setCheckpoints((data || []) as CheckpointRecord[]);
    } catch (error) {
      showError('Erro ao carregar checkpoints', error);
    } finally {
      setLoadingCheckpoints(false);
    }
  }, [selectedRouteId, showError]);

  useEffect(() => {
    void loadCheckpoints();
  }, [loadCheckpoints]);

  const validate = useCallback((form: CheckpointFormData): string | null => {
    if (!form.name?.trim()) return 'Informe o nome do checkpoint.';
    if (['geofence', 'mixed'].includes(form.validation_mode || 'geofence') &&
      (form.latitude == null || form.longitude == null)) {
      return 'Selecione a localização no mapa para usar a validação por GPS.';
    }
    if (['code', 'mixed'].includes(form.validation_mode || '')) {
      if (!form.partner_id) return 'Selecione o parceiro responsável pelo código.';
      if (!form.partner_code?.trim()) return 'Informe ou gere o código de contingência.';
    }
    return null;
  }, []);

  const saveCheckpoint = useCallback(async (form: CheckpointFormData, checkpointId?: string) => {
    if (!selectedRouteId) throw new Error('Selecione uma rota.');
    const validationError = validate(form);
    if (validationError) throw new Error(validationError);

    setBusyId(checkpointId || 'new');
    try {
      const payload = checkpointToPayload(form, selectedRouteId);
      const query = checkpointId
        ? supabase.from('route_checkpoints').update(payload).eq('id', checkpointId)
        : supabase.from('route_checkpoints').insert(payload);
      const { error } = await query;
      if (error) throw error;
      toast({ title: checkpointId ? 'Checkpoint atualizado' : 'Checkpoint criado' });
      await loadCheckpoints();
    } catch (error) {
      showError('Erro ao salvar checkpoint', error);
      throw error;
    } finally {
      setBusyId(null);
    }
  }, [selectedRouteId, validate, toast, loadCheckpoints, showError]);

  const toggleCheckpoint = useCallback(async (checkpoint: CheckpointRecord) => {
    setBusyId(checkpoint.id);
    try {
      const nextValue = !(checkpoint.is_active ?? true);
      const { error } = await supabase
        .from('route_checkpoints')
        .update({ is_active: nextValue })
        .eq('id', checkpoint.id);
      if (error) throw error;
      setCheckpoints((items) => items.map((item) =>
        item.id === checkpoint.id ? { ...item, is_active: nextValue } : item));
      toast({ title: nextValue ? 'Checkpoint ativado' : 'Checkpoint desativado' });
    } catch (error) {
      showError('Erro ao alterar status', error);
    } finally {
      setBusyId(null);
    }
  }, [toast, showError]);

  const moveCheckpoint = useCallback(async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    const current = checkpoints[index];
    const target = checkpoints[targetIndex];
    if (!current || !target) return;

    setBusyId(current.id);
    const currentOrder = { order_sequence: target.order_sequence, day_number: target.day_number };
    const targetOrder = { order_sequence: current.order_sequence, day_number: current.day_number };
    try {
      const { error: firstError } = await supabase
        .from('route_checkpoints').update(currentOrder).eq('id', current.id);
      if (firstError) throw firstError;
      const { error: secondError } = await supabase
        .from('route_checkpoints').update(targetOrder).eq('id', target.id);
      if (secondError) {
        await supabase.from('route_checkpoints').update({
          order_sequence: current.order_sequence,
          day_number: current.day_number,
        }).eq('id', current.id);
        throw secondError;
      }
      await loadCheckpoints();
    } catch (error) {
      showError('Erro ao reordenar checkpoints', error);
    } finally {
      setBusyId(null);
    }
  }, [checkpoints, loadCheckpoints, showError]);

  const deleteCheckpoint = useCallback(async (checkpoint: CheckpointRecord) => {
    if (!window.confirm(`Excluir o checkpoint "${checkpoint.name}"? Os carimbos já emitidos serão preservados sempre que possível.`)) return;
    setBusyId(checkpoint.id);
    try {
      const { error } = await supabase.from('route_checkpoints').delete().eq('id', checkpoint.id);
      if (error) throw error;
      toast({ title: 'Checkpoint excluído' });
      await loadCheckpoints();
    } catch (error) {
      showError('Erro ao excluir checkpoint', error);
    } finally {
      setBusyId(null);
    }
  }, [toast, loadCheckpoints, showError]);

  const generatePartnerCode = useCallback(async (): Promise<string> => {
    const { data, error } = await supabase.rpc('generate_partner_code');
    if (!error && data) return data;
    return `MS-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
  }, []);

  return {
    routes, partners, selectedRouteId, setSelectedRouteId,
    checkpoints, loadingRoutes, loadingCheckpoints, busyId,
    saveCheckpoint, toggleCheckpoint, moveCheckpoint, deleteCheckpoint, generatePartnerCode,
  };
}
