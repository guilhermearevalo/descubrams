export type ValidationMode = 'geofence' | 'code' | 'mixed';

export interface CheckpointRecord {
  id: string;
  route_id: string;
  order_sequence: number;
  day_number: number;
  day_title?: string | null;
  name: string;
  slug?: string | null;
  category?: string | null;
  name_en?: string | null;
  name_es?: string | null;
  description?: string | null;
  description_en?: string | null;
  description_es?: string | null;
  history?: string | null;
  history_en?: string | null;
  history_es?: string | null;
  address?: string | null;
  opening_hours?: string | null;
  phone?: string | null;
  instagram_url?: string | null;
  website_url?: string | null;
  video_url?: string | null;
  image_url?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  geofence_radius?: number | null;
  points_reward?: number | null;
  validation_mode?: ValidationMode | null;
  partner_id?: string | null;
  partner_code?: string | null;
  requires_photo?: boolean | null;
  stamp_fragment_number?: number | null;
  is_mandatory?: boolean | null;
  is_active?: boolean | null;
}

export type CheckpointFormData = Omit<CheckpointRecord, 'id' | 'route_id'>;

export const CHECKPOINT_CATEGORIES = [
  { value: 'attraction', label: 'Atrativo turístico' },
  { value: 'park', label: 'Parque e área verde' },
  { value: 'museum', label: 'Museu e cultura' },
  { value: 'gastronomy', label: 'Gastronomia' },
  { value: 'nature', label: 'Natureza e aventura' },
  { value: 'religious', label: 'Turismo religioso' },
  { value: 'shopping', label: 'Compras e artesanato' },
  { value: 'partner', label: 'Estabelecimento parceiro' },
  { value: 'other', label: 'Outro' },
] as const;

export function slugifyCheckpoint(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export function createEmptyCheckpoint(order = 1): CheckpointFormData {
  return {
    name: '',
    slug: '',
    category: 'attraction',
    name_en: '',
    name_es: '',
    description: '',
    description_en: '',
    description_es: '',
    history: '',
    history_en: '',
    history_es: '',
    address: '',
    opening_hours: '',
    phone: '',
    instagram_url: '',
    website_url: '',
    video_url: '',
    image_url: '',
    order_sequence: order,
    day_number: 1,
    latitude: null,
    longitude: null,
    geofence_radius: 100,
    points_reward: 10,
    validation_mode: 'geofence',
    partner_id: null,
    partner_code: '',
    requires_photo: false,
    stamp_fragment_number: order,
    is_mandatory: true,
    is_active: true,
  };
}

export function checkpointToForm(checkpoint: CheckpointRecord): CheckpointFormData {
  const { id: _id, route_id: _routeId, ...form } = checkpoint;
  return { ...createEmptyCheckpoint(checkpoint.order_sequence), ...form };
}

export function checkpointToPayload(form: CheckpointFormData, routeId: string) {
  return {
    ...form,
    route_id: routeId,
    slug: slugifyCheckpoint(form.slug || form.name) || null,
    category: form.category || 'attraction',
    order_sequence: Math.max(1, Number(form.order_sequence) || 1),
    day_number: Math.max(1, Number(form.day_number) || 1),
    geofence_radius: Math.max(10, Number(form.geofence_radius) || 100),
    points_reward: Math.max(0, Number(form.points_reward) || 10),
    partner_id: form.partner_id || null,
    partner_code: form.partner_code?.trim() || null,
    is_mandatory: form.is_mandatory ?? true,
    is_active: form.is_active ?? true,
  };
}

export function checkpointCategoryLabel(category?: string | null): string {
  return CHECKPOINT_CATEGORIES.find((item) => item.value === category)?.label || 'Atrativo turístico';
}

export function validationModeLabel(mode?: string | null): string {
  if (mode === 'code') return 'Código';
  if (mode === 'mixed') return 'GPS + código';
  return 'GPS';
}
