import {useEffect} from 'react';
import {useSubirEvidenciaTareaMutation} from '@/modules/archivos/archivosApi';
import {validarArchivos,errorMensaje} from '@/modules/archivos/archivoLogic';
import {usePermisosGestion} from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { UploadCloud, CheckCircle2, FileText, Loader2, Paperclip, Trash2 } from "lucide-react"
import toast from "react-hot-toast"

interface TareaEvidenciaModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tareaId: number | null
  tareaNombre?: string
  onEvidenciaUploaded: () => void
}

export function TareaEvidenciaModal({
  open,
  onOpenChange,
  tareaId,
  tareaNombre,
  onEvidenciaUploaded,
}: TareaEvidenciaModalProps) {
  const {gestionId,tienePermiso}=usePermisosGestion();
  const [subir]=useSubirEvidenciaTareaMutation();
  const puede=tienePermiso('tareas.adjuntar_evidencia')&&tienePermiso('tareas.completar');
  useEffect(()=>{setFiles([]);},[tareaId,open,gestionId]);
  const [files, setFiles] = useState<File[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files)
      setFiles((prev) => [...prev, ...selectedFiles])
      toast.success(`${selectedFiles.length} archivo(s) agregado(s)`)
    }
  }

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tareaId || !gestionId || !puede || files.length === 0) {
      toast.error("Por favor adjunta al menos un documento de prueba para guardar.")
      return
    }

    try {
      setIsSubmitting(true)
      const error=validarArchivos(files);if(error)throw new Error(error);
      await subir({id:tareaId,gestionId,files}).unwrap();

      toast.success("¡Documento(s) de prueba subido(s) y tarea completada exitosamente!")
      setFiles([])
      onEvidenciaUploaded()
      onOpenChange(false)
    } catch (error: any) {
      console.error("Error al subir evidencia:", error)
      toast.error(errorMensaje(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
            Subir Documento(s) de Prueba / Evidencia
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Adjunta uno o múltiples archivos de evidencia para cumplir y cerrar la tarea <strong className="text-foreground">{tareaNombre}</strong>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="relative border-2 border-dashed border-emerald-500/40 rounded-xl p-6 flex flex-col items-center justify-center text-center bg-emerald-50/20 dark:bg-emerald-950/10 hover:bg-emerald-50/40 transition-colors cursor-pointer">
            <input
              type="file"
              multiple
              accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg"
              onChange={handleFileChange}
              disabled={isSubmitting}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
            <div className="p-3 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-full mb-2">
              <UploadCloud className="h-7 w-7" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              Haz clic o arrastra tus archivos de evidencia aquí
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Puedes seleccionar varios archivos (PDF, DOCX, XLSX, JPG y PNG; hasta 10 archivos de 10 MB)
            </p>
          </div>

          {files.length > 0 && (
            <div className="p-3 border rounded-lg bg-card space-y-2 text-xs max-h-48 overflow-y-auto">
              <p className="font-bold text-muted-foreground uppercase text-[10px]">
                Archivos seleccionados ({files.length})
              </p>
              {files.map((f, i) => (
                <div key={i} className="flex items-center justify-between p-2 border rounded bg-muted/30 gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <Paperclip className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate font-medium text-foreground">{f.name}</span>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      ({(f.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => handleRemoveFile(i)}
                    className="text-destructive hover:bg-destructive/10 shrink-0 h-6 w-6"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting || !puede || files.length === 0} className="gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold">
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              Subir y Cumplir Tarea
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
