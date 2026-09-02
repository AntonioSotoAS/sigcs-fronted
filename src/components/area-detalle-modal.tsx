import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Building2Icon, UserIcon, FileTextIcon, TagIcon, CheckCircle2Icon, XCircleIcon } from "lucide-react"
import type { Area } from "@/modules/area/types"

interface AreaDetalleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  area: Area | null;
}

export function AreaDetalleModal({ open, onOpenChange, area }: AreaDetalleModalProps) {
  if (!area) return null;

  const responsableNombre = area.responsable
    ? `${area.responsable.nombres} ${area.responsable.apellidoPaterno} ${area.responsable.apellidoMaterno || ''}`.trim()
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden border">
        {/* Banner Header */}
        <div className="bg-gradient-to-r from-red-700 via-red-800 to-rose-900 p-6 text-white relative">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-white/10 backdrop-blur-md rounded-xl border border-white/20">
                <Building2Icon className="h-6 w-6 text-white" />
              </div>
              <div>
                <span className="text-xs font-mono tracking-widest text-red-200 uppercase font-semibold">
                  Área #{area.id}
                </span>
                <DialogTitle className="text-xl font-bold text-white leading-snug">
                  {area.nombre}
                </DialogTitle>
              </div>
            </div>
            <Badge
              variant={area.activo ? "default" : "secondary"}
              className={area.activo ? "bg-emerald-500 hover:bg-emerald-600 text-white font-semibold" : "bg-slate-700 text-slate-200"}
            >
              {area.activo ? (
                <span className="flex items-center gap-1">
                  <CheckCircle2Icon className="h-3 w-3" /> Activo
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <XCircleIcon className="h-3 w-3" /> Inactivo
                </span>
              )}
            </Badge>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 bg-card">
          <div className="grid grid-cols-2 gap-4">
            {/* Tipo */}
            <div className="p-3.5 rounded-lg border bg-muted/30 flex items-start gap-3">
              <TagIcon className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Tipo de Área</p>
                <p className="text-sm font-semibold text-foreground mt-0.5">{area.tipo || "General"}</p>
              </div>
            </div>

            {/* Responsable */}
            <div className="p-3.5 rounded-lg border bg-muted/30 flex items-start gap-3">
              <UserIcon className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Responsable</p>
                {responsableNombre ? (
                  <div>
                    <p className="text-sm font-semibold text-foreground mt-0.5">{responsableNombre}</p>
                    <p className="text-xs font-mono text-muted-foreground">DNI: {area.responsable?.dni}</p>
                  </div>
                ) : (
                  <p className="text-sm font-medium text-slate-500 italic mt-0.5">Sin responsable asignado</p>
                )}
              </div>
            </div>
          </div>

          {/* Descripción */}
          <div className="p-4 rounded-lg border bg-muted/20 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <FileTextIcon className="h-4 w-4 text-slate-500" />
              <span>Descripción</span>
            </div>
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-line">
              {area.descripcion || "Sin descripción registrada."}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
