import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Building2, User, Target, FileText, ListChecks, Hash, Star, Eye, Download, Paperclip, FileSpreadsheet } from "lucide-react"
import type { Proceso } from "@/modules/proceso/types"
import toast from "react-hot-toast"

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

  const getFullFileUrl = (rawUrl: string) => {
    if (!rawUrl) return ""
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) return rawUrl
    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3007/api').replace(/\/+$/, '')
    const cleanPath = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`
    return `${baseUrl}${cleanPath}`
  }

  const handleViewFileUrl = (url: string) => {
    if (!url) return
    const fullUrl = getFullFileUrl(url)
    window.open(fullUrl, "_blank", "noopener,noreferrer")
  }

  const handleDownloadFileUrl = async (url: string) => {
    if (!url) return
    const fullUrl = getFullFileUrl(url)
    const fileName = url.split("/").pop() || "formato-descargado"

    try {
      toast.loading("Iniciando descarga...", { id: "downloading-toast" })
      const response = await fetch(fullUrl)
      if (!response.ok) throw new Error("No se pudo obtener el archivo del servidor")

      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = blobUrl
      a.download = fileName
      document.body.appendChild(a)
      a.click()

      window.URL.revokeObjectURL(blobUrl)
      document.body.removeChild(a)
      toast.success("Descarga completada con éxito", { id: "downloading-toast" })
    } catch (error) {
      console.error("Error descargando archivo:", error)
      toast.error("Error al descargar el archivo", { id: "downloading-toast" })
      window.open(fullUrl, "_blank")
    }
  }

  const getFileIcon = (url: string) => {
    const ext = url.split(".").pop()?.toLowerCase() || ""
    if (ext === "pdf") return <FileText className="h-4 w-4 text-red-500 shrink-0" />
    if (["doc", "docx"].includes(ext)) return <FileText className="h-4 w-4 text-blue-500 shrink-0" />
    if (["xls", "xlsx"].includes(ext)) return <FileSpreadsheet className="h-4 w-4 text-emerald-500 shrink-0" />
    return <Paperclip className="h-4 w-4 text-slate-500 shrink-0" />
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

          {/* FORMATOS Y PLANTILLAS ADJUNTAS */}
          {proceso.pathFormatos && proceso.pathFormatos.length > 0 && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between border-b pb-2">
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Paperclip className="h-4 w-4 text-primary" />
                  <span>Formatos y Plantillas Adjuntas</span>
                </div>
                <Badge variant="outline" className="text-xs font-mono">
                  {proceso.pathFormatos.length} archivo(s)
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {proceso.pathFormatos.map((url, idx) => {
                  const filename = url.split("/").pop() || `Formato ${idx + 1}`
                  return (
                    <div key={idx} className="flex items-center justify-between p-3 border rounded-lg bg-card hover:bg-muted/30 transition-colors">
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        {getFileIcon(url)}
                        <span className="text-sm font-medium text-foreground truncate">{filename}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 text-xs gap-1 hover:bg-primary/10 hover:text-primary"
                          onClick={() => handleViewFileUrl(url)}
                        >
                          <Eye className="h-3.5 w-3.5 text-primary" />
                          <span>Ver</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs gap-1 border-muted hover:border-primary hover:text-primary"
                          onClick={() => handleDownloadFileUrl(url)}
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Descargar</span>
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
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

        <DialogFooter className="pt-3 border-t -mx-6 -mb-6 px-6 py-3.5 rounded-b-xl bg-muted/20">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
