import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Building2, User, Target, FileText, ListChecks, Hash, Star } from "lucide-react"
import type { Proceso } from "@/modules/proceso/types"

interface ProcesoDetalleModalProps {
  proceso: Proceso | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ProcesoDetalleModal({ proceso, open, onOpenChange }: ProcesoDetalleModalProps) {
  if (!proceso) return null

  const responsableName = proceso.responsable
    ? `${proceso.responsable.nombres || ''} ${proceso.responsable.apellidoPaterno || ''}`.trim()
    : "Sin asignación"

  const getPasoResponsableName = (paso: any) => {
    if (typeof paso.responsable === "object" && paso.responsable !== null) {
      return `${paso.responsable.nombres || ''} ${paso.responsable.apellidoPaterno || ''}`.trim()
    }
    if (typeof paso.responsable === "string" && paso.responsable.trim()) {
      return paso.responsable
    }
    return null
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto p-6">
        <DialogHeader className="space-y-2 pb-2 border-b">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 font-mono text-xs font-bold px-2.5 py-1 bg-primary/10 text-primary rounded-md border border-primary/20">
                <Hash className="h-3 w-3" />
                {proceso.codigo}
              </span>
              <span className="font-mono text-xs px-2.5 py-1 rounded bg-muted font-semibold">
                v{proceso.version || "1.0"}
              </span>
              {proceso.esPrincipal && (
                <Badge variant="outline" className="text-xs border-primary text-primary font-semibold gap-1">
                  <Star className="h-3 w-3 fill-primary" />
                  Versión Principal
                </Badge>
              )}
              <Badge variant={proceso.activo ? "default" : "secondary"} className="text-xs">
                {proceso.activo ? "Activo" : "Inactivo"}
              </Badge>
            </div>
          </div>
          <DialogTitle className="text-xl font-bold text-foreground">
            {proceso.nombre}
          </DialogTitle>
          {proceso.descripcion && (
            <DialogDescription className="text-sm text-muted-foreground line-clamp-2">
              {proceso.descripcion}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* CARDS DE INFORMACIÓN CLAVE */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Card className="bg-muted/30 border-muted">
              <CardContent className="p-3.5 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Área Pertenece</p>
                  <p className="text-sm font-medium text-foreground mt-0.5">{proceso.area?.nombre ?? "—"}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-muted/30 border-muted">
              <CardContent className="p-3.5 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Responsable del Proceso</p>
                  <p className="text-sm font-medium text-foreground mt-0.5">{responsableName}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* OBJETIVO DEL PROCESO */}
          {proceso.objetivo && (
            <Card className="bg-primary/5 border-primary/15">
              <CardContent className="p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-primary font-semibold text-xs uppercase tracking-wider">
                  <Target className="h-3.5 w-3.5" />
                  Objetivo del Proceso
                </div>
                <p className="text-sm text-foreground leading-relaxed">{proceso.objetivo}</p>
              </CardContent>
            </Card>
          )}

          {/* DESCRIPCIÓN EXTENDIDA */}
          {proceso.descripcion && !proceso.objetivo && (
            <Card className="bg-muted/20 border-muted">
              <CardContent className="p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-muted-foreground font-semibold text-xs uppercase tracking-wider">
                  <FileText className="h-3.5 w-3.5" />
                  Detalles Adicionales
                </div>
                <p className="text-sm text-foreground leading-relaxed">{proceso.descripcion}</p>
              </CardContent>
            </Card>
          )}

          {/* ACTIVIDADES / PASOS EN SECUENCIA */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <ListChecks className="h-4 w-4 text-primary" />
                <span>Actividades del Proceso</span>
              </div>
              <Badge variant="outline" className="text-xs font-mono">
                {proceso.pasos?.length ?? 0} pasos
              </Badge>
            </div>

            {!proceso.pasos || proceso.pasos.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground text-sm border rounded-lg bg-muted/10 border-dashed">
                Este proceso no tiene actividades o pasos definidos.
              </div>
            ) : (
              <div className="relative pl-3 space-y-3 before:absolute before:left-6 before:top-3 before:bottom-3 before:w-0.5 before:bg-muted-foreground/20">
                {proceso.pasos.map((paso, index) => {
                  const respPaso = getPasoResponsableName(paso)
                  return (
                    <div key={paso.id ?? index} className="relative flex items-start gap-3 group">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-xs shadow-sm z-10">
                        {paso.orden}
                      </div>
                      <div className="flex-1 rounded-lg border bg-card p-3 shadow-xs transition-colors hover:border-primary/40">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-medium text-sm text-foreground">{paso.nombre}</p>
                          {respPaso && (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
                              <User className="h-3 w-3" />
                              {respPaso}
                            </span>
                          )}
                        </div>
                        {paso.descripcion && (
                          <p className="text-xs text-muted-foreground mt-1.5 leading-normal">
                            {paso.descripcion}
                          </p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="pt-3 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
