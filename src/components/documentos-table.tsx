import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { MoreHorizontalIcon, PencilIcon, Trash2Icon, EyeIcon, FileText, DownloadIcon, Loader2, ExternalLinkIcon } from "lucide-react"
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

  const handleDownloadFileUrl = (url: string) => {
    window.open(getFullUrl(url), "_blank")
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
                            <DropdownMenuItem onClick={() => handleDownloadFileUrl(doc.archivoUrl!)}>
                              <DownloadIcon className="mr-2 h-4 w-4" />
                              Descargar archivo
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => navigate(`/inicio/documentos/nuevo`)}>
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
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-primary/10 text-primary font-bold">
                {selectedDoc?.codigo}
              </span>
            </div>
            <DialogTitle className="text-xl font-bold">{selectedDoc?.nombre}</DialogTitle>
            <DialogDescription>
              {selectedDoc?.tipoDocumento?.nombre ?? "Documento"} {selectedDoc?.fechaDocumento ? `• (${String(selectedDoc.fechaDocumento).split("T")[0]})` : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3 p-3 bg-muted/40 rounded-lg text-sm">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">Unidad de Gestión</p>
                <p className="font-medium mt-0.5">{selectedDoc?.unidadGestion ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">Área</p>
                <p className="font-medium mt-0.5">{selectedDoc?.area?.nombre ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">Proceso Relacionado</p>
                <p className="font-medium mt-0.5 text-primary">{selectedDoc?.proceso?.nombre ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">Responsable</p>
                <p className="font-medium mt-0.5">
                  {selectedDoc?.responsable?.nombres
                    ? `${selectedDoc.responsable.nombres} ${selectedDoc.responsable.apellidoPaterno || ''}`
                    : "—"}
                </p>
              </div>
            </div>

            {/* LISTA DE ARCHIVOS ADJUNTOS EN PATHARCHIVOS */}
            {((selectedDoc?.pathArchivos && selectedDoc.pathArchivos.length > 0) || selectedDoc?.archivoUrl) && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Archivos adjuntos ({(selectedDoc?.pathArchivos?.length || 1)})
                </p>
                <div className="space-y-2">
                  {(selectedDoc?.pathArchivos && selectedDoc.pathArchivos.length > 0
                    ? selectedDoc.pathArchivos
                    : [selectedDoc!.archivoUrl!]
                  ).map((url, idx) => {
                    const fileName = url.split("/").pop() || `Archivo ${idx + 1}`
                    return (
                      <div key={idx} className="p-3 border rounded-lg bg-card flex items-center justify-between">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <div className="p-2 bg-red-600 text-white rounded font-bold text-xs uppercase shrink-0">
                            FILE
                          </div>
                          <div className="truncate">
                            <p className="text-sm font-semibold truncate">{fileName}</p>
                            <p className="text-xs text-muted-foreground font-mono truncate">{url}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDownloadFileUrl(url)}
                          >
                            <ExternalLinkIcon className="h-4 w-4 mr-1" />
                            Ver / Descargar
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedDoc(null)}>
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
