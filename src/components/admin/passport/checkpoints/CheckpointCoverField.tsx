import { useEffect, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface CheckpointCoverFieldProps {
  imageUrl?: string | null;
  onChange: (file: File | null, removeExisting: boolean) => void;
}

export default function CheckpointCoverField({ imageUrl, onChange }: CheckpointCoverFieldProps) {
  const [preview, setPreview] = useState<string | null>(imageUrl || null);

  useEffect(() => {
    setPreview(imageUrl || null);
  }, [imageUrl]);

  useEffect(() => () => {
    if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
  }, [preview]);

  const handleFile = (file?: File) => {
    if (!file) return;
    if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
    onChange(file, false);
  };

  const remove = () => {
    if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
    setPreview(null);
    onChange(null, true);
  };

  return (
    <div className="space-y-3">
      <Label>Foto de capa</Label>
      {preview ? (
        <div className="relative h-52 overflow-hidden rounded-xl border bg-muted">
          <img src={preview} alt="Pré-visualização da capa" className="h-full w-full object-cover" />
          <div className="absolute right-3 top-3 flex gap-2">
            <Button type="button" variant="secondary" size="sm" asChild>
              <label className="cursor-pointer"><Upload className="mr-2 h-4 w-4" />Trocar
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => handleFile(event.target.files?.[0])} />
              </label>
            </Button>
            <Button type="button" variant="destructive" size="icon" onClick={remove} aria-label="Remover foto"><Trash2 className="h-4 w-4" /></Button>
          </div>
        </div>
      ) : (
        <label className="flex h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-muted/30 text-center transition-colors hover:bg-muted/60">
          <ImagePlus className="h-8 w-8 text-muted-foreground" />
          <span className="text-sm font-medium">Enviar foto do computador</span>
          <span className="text-xs text-muted-foreground">JPG, PNG ou WebP · até 5 MB</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => handleFile(event.target.files?.[0])} />
        </label>
      )}
    </div>
  );
}
