import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, CheckCircle2, Trash2, ExternalLink, Loader2, Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUploadMediaMutation, getFullMediaUrl } from '@/modules/media/api/mediaApi';
import toast from 'react-hot-toast';

interface MediaFileUploaderProps {
  targetPath: string;
  onFileUploaded: (fileData: { url: string; filename: string; originalName: string; size?: number }) => void;
  onFileRemoved?: () => void;
  initialUrl?: string;
  initialName?: string;
  label?: string;
  description?: string;
  accept?: string;
  disabled?: boolean;
  required?: boolean;
}

export function MediaFileUploader({
  targetPath,
  onFileUploaded,
  onFileRemoved,
  initialUrl = '',
  initialName = '',
  label = 'Documento o Evidencia',
  description = 'Sube un archivo en PDF, Word, Excel o imagen (hasta 25MB)',
  accept = '.pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg',
  disabled = false,
}: MediaFileUploaderProps) {
  const [uploadMedia, { isLoading: isUploading }] = useUploadMediaMutation();
  const [currentUrl, setCurrentUrl] = useState<string>(initialUrl);
  const [currentName, setCurrentName] = useState<string>(initialName);
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file) return;

    // 25MB limit check
    if (file.size > 25 * 1024 * 1024) {
      toast.error('El archivo no debe exceder los 25 MB.');
      return;
    }

    try {
      const toastId = toast.loading(`Subiendo "${file.name}" al módulo Media...`);
      const res = await uploadMedia({
        file,
        targetPath,
        fileName: file.name,
      }).unwrap();

      const uploadedUrl = res.url || res.filepath || '';
      const originalName = file.name;

      setCurrentUrl(uploadedUrl);
      setCurrentName(originalName);
      setFileSize(file.size);

      onFileUploaded({
        url: uploadedUrl,
        filename: res.filename || originalName,
        originalName,
        size: file.size,
      });

      toast.success('Archivo subido y registrado en Media.', { id: toastId });
    } catch (err: any) {
      console.error('Error al subir archivo:', err);
      toast.error(err?.data?.message || 'Error al subir el archivo a Media.');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled || isUploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentUrl('');
    setCurrentName('');
    setFileSize(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (onFileRemoved) {
      onFileRemoved();
    }
  };

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Paperclip className="h-3.5 w-3.5 text-muted-foreground" />
          {label}
        </label>
        {currentUrl && (
          <span className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Almacenado en /media/{targetPath}
          </span>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleInputChange}
        className="hidden"
        disabled={disabled || isUploading}
      />

      {currentUrl ? (
        <div className="flex items-center justify-between p-3 rounded-lg border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20 dark:border-emerald-900/50 transition-all">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="h-9 w-9 rounded-md bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate max-w-[260px] sm:max-w-xs" title={currentName}>
                {currentName || 'Documento adjunto'}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                {fileSize && <span>{formatFileSize(fileSize)}</span>}
                <span>•</span>
                <span className="text-emerald-700 font-mono text-[10px] truncate max-w-[200px]">
                  {currentUrl}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <a
              href={getFullMediaUrl(currentUrl)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center h-8 w-8 rounded hover:bg-emerald-100/70 text-emerald-700 transition-colors"
              title="Abrir o visualizar archivo"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
            {!disabled && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleRemove}
                className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                title="Eliminar y seleccionar otro"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
          className={`cursor-pointer border-2 border-dashed rounded-lg p-4 text-center transition-all flex flex-col items-center justify-center gap-2 ${
            isDragOver
              ? 'border-red-500 bg-red-50/50 dark:bg-red-950/20'
              : 'border-muted-foreground/25 hover:border-red-400 hover:bg-muted/30'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {isUploading ? (
            <div className="flex flex-col items-center gap-2 py-1">
              <Loader2 className="h-6 w-6 text-red-600 animate-spin" />
              <p className="text-xs font-medium text-foreground">Guardando archivo en módulo Media...</p>
              <p className="text-[10px] text-muted-foreground">Ruta: media/{targetPath}</p>
            </div>
          ) : (
            <>
              <div className="h-10 w-10 rounded-full bg-red-50 dark:bg-red-950/40 text-red-700 flex items-center justify-center">
                <UploadCloud className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-foreground">
                  <span className="font-semibold text-red-700 underline">Haz clic para seleccionar</span> o arrastra un archivo aquí
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{description}</p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

