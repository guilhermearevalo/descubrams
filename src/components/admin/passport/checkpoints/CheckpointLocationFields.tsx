import { useState } from 'react';
import { MapPin } from 'lucide-react';
import LocationPicker from '@/components/admin/LocationPicker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CheckpointFormData } from './checkpointTypes';

const RADII = [50, 100, 150, 300, 500];
interface Props { form: CheckpointFormData; onChange: (patch: Partial<CheckpointFormData>) => void }

export default function CheckpointLocationFields({ form, onChange }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const needsLocation = form.validation_mode === 'geofence' || form.validation_mode === 'mixed';

  return (
    <div className="space-y-4 rounded-xl border p-4">
      <div><h3 className="font-semibold">Localização e área de check-in</h3><p className="text-sm text-muted-foreground">Busque o endereço, arraste o pino e veja no mapa o raio aceito para o GPS.</p></div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Raio:</span>
        {RADII.map((radius) => <Button key={radius} type="button" size="sm" variant={form.geofence_radius === radius ? 'default' : 'outline'} onClick={() => onChange({ geofence_radius: radius })}>{radius}m</Button>)}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><Label>Latitude</Label><Input readOnly value={form.latitude?.toFixed(6) || ''} placeholder="Selecione no mapa" /></div>
        <div className="space-y-2"><Label>Longitude</Label><Input readOnly value={form.longitude?.toFixed(6) || ''} placeholder="Selecione no mapa" /></div>
        <div className="space-y-2"><Label>Raio personalizado (metros)</Label><Input type="number" min={10} max={1000} value={form.geofence_radius || 100} onChange={(e) => onChange({ geofence_radius: Number(e.target.value) || 100 })} /></div>
        <div className="flex items-end"><Button type="button" variant="outline" className="w-full" onClick={() => setPickerOpen(true)}><MapPin className="mr-2 h-4 w-4" />Abrir mapa e escolher ponto{needsLocation ? ' *' : ''}</Button></div>
      </div>
      <LocationPicker
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        initialLocation={form.latitude != null && form.longitude != null ? { latitude: form.latitude, longitude: form.longitude, address: form.address || undefined, geofenceRadius: form.geofence_radius || 100 } : undefined}
        onLocationSelect={(location) => {
          const observations = location.observations?.trim();
          onChange({
            latitude: location.latitude,
            longitude: location.longitude,
            address: location.address || form.address,
            geofence_radius: location.geofenceRadius || form.geofence_radius,
            description: observations ? `${form.description || ''}${form.description ? '\n\n' : ''}Observações do local: ${observations}` : form.description,
          });
          setPickerOpen(false);
        }}
      />
    </div>
  );
}
