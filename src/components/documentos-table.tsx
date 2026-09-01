import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import {
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
  EyeIcon,
  FileText,
  DownloadIcon,
  Loader2,
  ExternalLinkIcon,
  Building2,
  Layers,
  GitBranch,
  UserCheck,
  FileSpreadsheet,
  FileImage,
  FileCode,
  File,
  Calendar,
  Info
} from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useNavigate } from "react-router-dom"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useGetDocumentosQuery, useDeleteDocumentoMutation } from "@/modules/documento/api/documentoApi"
import type { Documento } from "@/modules/documento/types"
import toast from "react-hot-toast"

export function DocumentosTable() {
  const navigate = useNavigate()
  const { data: documentos = [], isLoading, isError } = useGetDocumentosQuery()
  const [deleteDocumento, { isLoading: isDeleting }] = useDeleteDocumentoMutation()

  const [selectedDoc, setSelectedDoc] = useState<Documento | null>(null)
  const [docToDelete, setDocToDelete] = useState<number | null>(null)

  const confirmDelete = async () => {
    if (docToDelete === null) return
    try {
      await deleteDocumento(docToDelete).unwrap()
      toast.success("Documento eliminado exitosamente")
    } catch (error: any) {
      console.error("Error al eliminar documento:", error)
      const errorMessage = error?.data?.message || "Hubo un error al eliminar el documento"
      toast.error(errorMessage)
    } finally {
      setDocToDelete(null)
    }
  }

  const getFullUrl = (url: string) => {
    return url.startsWith("http")
      ? url
      : `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${url}`
  }

  const handleViewFileUrl = (url: string) => {
    window.open(getFullUrl(url), "_blank")
  }

  const handleDownloadFileUrl = async (url: string, fileName?: string) => {
    const fullUrl = getFullUrl(url)
    const name = fileName || url.split("/").pop() || "documento"
    try {
      const response = await fetch(fullUrl)
      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = blobUrl
      a.download = name
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(blobUrl)
      toast.success("Descarga iniciada")
    } catch {
      const a = document.createElement("a")
      a.href = fullUrl
      a.download = name
      a.target = "_blank"
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    }
  }

  // Helper para obtener icono, extensión y nombre visual limpio
  const getFileConfig = (url: string, defaultName?: string) => {
    const rawFileName = url.split("/").pop() || defaultName || "archivo"
    const ext = rawFileName.includes(".") ? rawFileName.split(".").pop()?.toLowerCase() || "" : ""

    // Determinar nombre legible si viene nombre asignado en doc
    const displayName = defaultName && defaultName.trim() !== "" ? defaultName : rawFileName

    if (ext === "pdf") {
      return {
        extLabel: "PDF",
        icon: FileText,
        badgeStyle: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200/50 dark:border-rose-900/50",
        iconColor: "text-rose-600 dark:text-rose-400",
        displayName,
      }
    }
    if (["doc", "docx"].includes(ext)) {
      return {
        extLabel: ext.toUpperCase(),
        icon: FileText,
        badgeStyle: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200/50 dark:border-blue-900/50",
        iconColor: "text-blue-600 dark:text-blue-400",
        displayName,
      }
    }
    if (["xls", "xlsx", "csv"].includes(ext)) {
      return {
        extLabel: ext.toUpperCase(),
        icon: FileSpreadsheet,
        badgeStyle: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200/50 dark:border-emerald-900/50",
        iconColor: "text-emerald-600 dark:text-emerald-400",
        displayName,
      }
    }
    if (["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext)) {
      return {
        extLabel: ext.toUpperCase(),
        icon: FileImage,
        badgeStyle: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200/50 dark:border-purple-900/50",
        iconColor: "text-purple-600 dark:text-purple-400",
        displayName,
      }
    }
    if (["json", "xml", "html", "js", "ts"].includes(ext)) {
      return {
        extLabel: ext.toUpperCase(),
        icon: FileCode,
        badgeStyle: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200/50 dark:border-amber-900/50",
        iconColor: "text-amber-600 dark:text-amber-400",
        displayName,
      }
    }
    return {
      extLabel: ext ? ext.toUpperCase() : "FILE",
      icon: File,
      badgeStyle: "bg-primary/10 text-primary border-primary/20",
      iconColor: "text-primary",
      displayName,
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64 border rounded-md bg-card">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex justify-center items-center h-64 border rounded-md bg-card">
        <p className="text-destructive">Error al cargar los documentos. Intenta nuevamente.</p>
      </div>
    )
  }

  return (
    <>
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nombre del Documento</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Área</TableHead>
              <TableHead>Proceso</TableHead>
              <TableHead>Responsable</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documentos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  No hay documentos registrados.
                </TableCell>
              </TableRow>
            ) : (
              documentos.map((doc) => {
                const respName = doc.responsable
                  ? `${doc.responsable.nombres} ${doc.responsable.apellidoPaterno || ''}`.trim()
                  : "—"

                const fileCount = doc.pathArchivos?.length || (doc.archivoUrl ? 1 : 0)

                return (
                  <TableRow key={doc.id} className="group">
                    <TableCell className="font-mono text-sm font-medium">{doc.codigo}</TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-primary shrink-0" />
                        <div>
                          <span>{doc.nombre}</span>
                          {fileCount > 0 && (
                            <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-muted text-muted-foreground">
                              {fileCount} {fileCount === 1 ? 'adjunto' : 'adjuntos'}
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {doc.tipoDocumento?.nombre ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {doc.area?.nombre ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm font-medium text-primary">
                      {doc.proceso?.nombre ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{respName}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger>
                          <Button variant="ghost" className="h-8 w-8 p-0" disabled={isDeleting}>
                            <span className="sr-only">Abrir menú</span>
                            <MoreHorizontalIcon className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setSelectedDoc(doc)}>
                            <EyeIcon className="mr-2 h-4 w-4" />
                            Ver Detalle
                          </DropdownMenuItem>
                          {doc.archivoUrl && (
                            <>
                              <DropdownMenuItem onClick={() => handleViewFileUrl(doc.archivoUrl!)}>
                                <EyeIcon className="mr-2 h-4 w-4 text-primary" />
                                Ver archivo
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDownloadFileUrl(doc.archivoUrl!, doc.archivoNombre)}>
                                <DownloadIcon className="mr-2 h-4 w-4 text-primary" />
                                Descargar archivo
                              </DropdownMenuItem>
                            </>
                          )}
                          <DropdownMenuItem onClick={() => navigate(`/inicio/documentos/editar/${doc.id}`)}>
                            <PencilIcon className="mr-2 h-4 w-4" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                            onClick={() => setDocToDelete(doc.id)}
                          >
                            <Trash2Icon className="mr-2 h-4 w-4" />
                            Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* MODAL DETALLE DOCUMENTO */}
      <Dialog open={!!selectedDoc} onOpenChange={(open) => !open && setSelectedDoc(null)}>
        <DialogContent className="sm:max-w-2xl p-6 gap-0 overflow-hidden">
          <DialogHeader className="space-y-1.5 pb-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center font-mono text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-bold">
                {selectedDoc?.codigo}
              </span>
              {selectedDoc?.tipoDocumento?.nombre && (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground font-medium border">
                  {selectedDoc.tipoDocumento.nombre}
                </span>
              )}
            </div>
            <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
              {selectedDoc?.nombre}
            </DialogTitle>
            {selectedDoc?.fechaDocumento && (
              <DialogDescription className="flex items-center gap-1.5 text-xs text-muted-foreground pt-0.5">
                <Calendar className="h-3.5 w-3.5" />
                <span>Fecha del documento: {String(selectedDoc.fechaDocumento).split("T")[0]}</span>
              </DialogDescription>
            )}
          </DialogHeader>

          <div className="space-y-4 py-1">
            {/* DESCRIPCIÓN SI EXISTE */}
            {selectedDoc?.descripcion && (
              <div className="p-3.5 rounded-xl bg-muted/30 border text-xs leading-relaxed text-muted-foreground flex gap-2.5 items-start">
                <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground mb-0.5">Descripción</p>
                  <p>{selectedDoc.descripcion}</p>
                </div>
              </div>
            )}

            {/* GRID DE INFORMACIÓN */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 bg-muted/30 border rounded-xl text-sm">
              <div className="flex items-start gap-2.5">
                <Building2 className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Unidad de Gestión de Calidad</p>
                  <p className="font-medium text-foreground mt-0.5 text-xs sm:text-sm">{selectedDoc?.unidadGestion || "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Layers className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Área</p>
                  <p className="font-medium text-foreground mt-0.5 text-xs sm:text-sm">{selectedDoc?.area?.nombre || "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <GitBranch className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Proceso Relacionado</p>
                  <p className="font-semibold text-primary mt-0.5 text-xs sm:text-sm">{selectedDoc?.proceso?.nombre || "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <UserCheck className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Responsable</p>
                  <p className="font-medium text-foreground mt-0.5 text-xs sm:text-sm">
                    {selectedDoc?.responsable?.nombres
                      ? `${selectedDoc.responsable.nombres} ${selectedDoc.responsable.apellidoPaterno || ''}`.trim()
                      : "—"}
                  </p>
                </div>
              </div>
            </div>

            {/* LISTA DE ARCHIVOS ADJUNTOS */}
            {((selectedDoc?.pathArchivos && selectedDoc.pathArchivos.length > 0) || selectedDoc?.archivoUrl) && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                    Archivos adjuntos ({(selectedDoc?.pathArchivos?.length || 1)})
                  </p>
                  {selectedDoc?.archivoTamaño && (
                    <span className="text-[11px] text-muted-foreground">
                      Tamaño: {selectedDoc.archivoTamaño}
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  {(selectedDoc?.pathArchivos && selectedDoc.pathArchivos.length > 0
                    ? selectedDoc.pathArchivos
                    : [selectedDoc!.archivoUrl!]
                  ).map((url, idx) => {
                    const fileConfig = getFileConfig(url, selectedDoc?.archivoNombre)
                    const IconComponent = fileConfig.icon

                    return (
                      <div
                        key={idx}
                        className="p-3 border rounded-xl bg-card hover:bg-accent/40 transition-colors flex items-center justify-between gap-3 shadow-2xs"
                      >
                        <div className="flex items-center gap-3 overflow-hidden min-w-0">
                          {/* BADGE ICONO EXTENSIÓN */}
                          <div className={`p-2 rounded-lg border flex items-center justify-center shrink-0 ${fileConfig.badgeStyle}`}>
                            <IconComponent className={`h-4 w-4 ${fileConfig.iconColor}`} />
                          </div>
                          <div className="truncate min-w-0">
                            <p className="text-xs font-bold text-foreground truncate" title={fileConfig.displayName}>
                              {fileConfig.displayName}
                            </p>
                            <p className="text-[10px] text-muted-foreground font-mono truncate" title={url}>
                              {url}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs px-3 gap-1.5 shadow-2xs hover:bg-accent"
                            onClick={() => handleViewFileUrl(url)}
                          >
                            <EyeIcon className="h-3.5 w-3.5 text-primary" />
                            Ver
                          </Button>
                          <Button
                            size="sm"
                            variant="default"
                            className="h-8 text-xs px-3 gap-1.5 shadow-xs"
                            onClick={() => handleDownloadFileUrl(url, fileConfig.displayName)}
                          >
                            <DownloadIcon className="h-3.5 w-3.5" />
                            Descargar
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="-mx-6 -mb-6 mt-4 px-6 py-3.5 bg-muted/40 border-t flex justify-end rounded-b-xl">
            <Button variant="outline" className="h-8 text-xs px-4" onClick={() => setSelectedDoc(null)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={docToDelete !== null}
        onOpenChange={(open) => !open && setDocToDelete(null)}
        title="¿Eliminar documento?"
        description="Esta acción eliminará el documento del sistema."
        onConfirm={confirmDelete}
        isDangerous={true}
        isLoading={isDeleting}
      />
    </>
  )
}

