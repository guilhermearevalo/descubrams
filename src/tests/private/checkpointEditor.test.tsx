import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CheckpointEditModal from '@/components/admin/passport/checkpoints/CheckpointEditModal';
import { createEmptyCheckpoint, type CheckpointRecord } from '@/components/admin/passport/checkpoints/checkpointTypes';

vi.mock('@/components/admin/LocationPicker', () => ({ default: () => null }));
vi.mock('@/components/admin/passport/checkpoints/checkpointImageUpload', () => ({ uploadCheckpointCover: vi.fn() }));

const checkpoint: CheckpointRecord = {
  ...createEmptyCheckpoint(), id: 'checkpoint-id', route_id: 'route-id', name: 'Atrativo de teste',
  latitude: -20.46, longitude: -54.62, requires_photo: true, is_mandatory: false,
  history: 'História cadastrada no atrativo', name_en: 'Test attraction', name_es: 'Atracción de prueba',
};

function renderEditor(record: CheckpointRecord | null, onSave = vi.fn().mockResolvedValue(undefined)) {
  const onClose = vi.fn();
  render(<CheckpointEditModal checkpoint={record} routeId="route-id" nextOrder={2}
    partners={[]} onClose={onClose} onSave={onSave} onGenerateCode={vi.fn().mockResolvedValue('MS-4281')} />);
  return { onSave, onClose };
}

describe('Checkpoint editor save flow', () => {
  it('saves edits without losing photo requirements, optional status, history or translations', async () => {
    const user = userEvent.setup();
    const { onSave, onClose } = renderEditor(checkpoint);
    await user.clear(screen.getByLabelText('Nome *'));
    await user.type(screen.getByLabelText('Nome *'), 'Atrativo atualizado');
    await user.click(screen.getByRole('button', { name: 'Salvar checkpoint' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Atrativo atualizado', requires_photo: true, is_mandatory: false,
      history: 'História cadastrada no atrativo', name_en: 'Test attraction', name_es: 'Atracción de prueba',
      latitude: -20.46, longitude: -54.62,
    }), 'checkpoint-id'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('does not persist a new GPS checkpoint without coordinates', async () => {
    const user = userEvent.setup();
    const { onSave, onClose } = renderEditor(null);
    await user.type(screen.getByLabelText('Nome *'), 'Novo atrativo');
    await user.click(screen.getByRole('button', { name: 'Salvar checkpoint' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps the editor open when persistence fails', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockRejectedValue(new Error('Falha no armazenamento'));
    const { onClose } = renderEditor(checkpoint, onSave);
    await user.click(screen.getByRole('button', { name: 'Salvar checkpoint' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onClose).not.toHaveBeenCalled();
  });
});
