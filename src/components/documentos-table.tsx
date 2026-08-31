import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MoreHorizontalIcon, PencilIcon, Trash2Icon, EyeIcon, FileText, DownloadIcon } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useNavigate } from "react-router-dom"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import toast from "react-hot-toast"

export interface DocumentoMock {
  id: number
  codigo: string
  nombre: string
  tipo: string
  unidadGestion: string
  area: string
  proceso: string
  responsable: string
  version: string
  fecha: string
  estado: "VIGENTE" | "BORRADOR" | "EN REVISION" | "OBSOLETO"
  archivoNombre: string
  archivoTamaño: string
  activo: boolean
}

const MOCK_DOCUMENTOS: DocumentoMock[] = [
  {
    id: 1,
    codigo: "DOC-001",
    nombre: "Lineamiento de Vista de la Causa",
    tipo: "Lineamiento",
    unidadGestion: "Segunda Sala Civil",
    area: "Mesa de Partes",
    proceso: "Vista de la causa",
    responsable: "Juan Pérez",
    version: "01",
    fecha: "21/05/2025",
    estado: "VIGENTE",
    archivoNombre: "L-GPJSC-04-v01.pdf",
    archivoTamaño: "1.24 MB",
    activo: true,
  },
  {
    id: 2,
    codigo: "DOC-002",
    nombre: "Procedimiento de Recepción de Apelación",
    tipo: "Procedimiento",
    unidadGestion: "Segunda Sala Civil",
    area: "Secretaria Judicial",
    proceso: "Recepción de apelación",
    responsable: "María Rodríguez",
    version: "02",
    fecha: "15/04/2025",
    estado: "VIGENTE",
    archivoNombre: "P-REC-APEL-v02.pdf",
    archivoTamaño: "2.15 MB",
    activo: true,
  },
  {
    id: 3,
    codigo: "DOC-003",
    nombre: "Manual de Notificaciones Judiciales",
    tipo: "Manual",
    unidadGestion: "Segunda Sala Civil",
    area: "Notificaciones",
    proceso: "Notificación",
    responsable: "Carlos López",
    version: "01",
    fecha: "10/01/2025",
    estado: "BORRADOR",
    archivoNombre: "M-NOTIF-v01.docx",
    archivoTamaño: "3.40 MB",
    activo: true,
  },
]

export function DocumentosTable() {
  const navigate = useNavigate()
  const [documentos, setDocumentos] = useState<DocumentoMock[]>(MOCK_DOCUMENTOS)
  const [selectedDoc, setSelectedDoc] = useState<DocumentoMock | null>(null)
  const [docToDelete, setDocToDelete] = useState<number | null>(null)

  const handleDelete = () => {
    if (docToDelete !== null) {
      setDocumentos((prev) => prev.filter((d) => d.id !== docToDelete))
      toast.success("Documento eliminado exitosamente")
      setDocToDelete(null)
    }
  }

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case "VIGENTE":
        return <Badge className="bg-emerald-600 hover:bg-emerald-700">Vigente</Badge>
      case "BORRADOR":
        return <Badge variant="secondary">Borrador</Badge>
      case "EN REVISION":
        return <Badge variant="outline" className="border-amber-500 text-amber-600">En revisión</Badge>
      case "OBSOLETO":
        return <Badge variant="destructive">Obsoleto</Badge>
      default:
        return <Badge variant="outline">{estado}</Badge>
    }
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
              <TableHead>Versión</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documentos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                  No hay documentos registrados.
                </TableCell>
              </TableRow>
            ) : (
              documentos.map((doc) => (
                <TableRow key={doc.id} className="group">
                  <TableCell className="font-mono text-sm font-medium">{doc.codigo}</TableCell>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <span>{doc.nombre}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{doc.tipo}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{doc.area}</TableCell>
                  <TableCell className="text-sm font-medium">{doc.proceso}</TableCell>
                  <TableCell className="text-sm">{doc.responsable}</TableCell>
                  <TableCell className="font-mono text-xs">v{doc.version}</TableCell>
                  <TableCell>{getEstadoBadge(doc.estado)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Abrir menú</span>
                          <MoreHorizontalIcon className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setSelectedDoc(doc)}>
                          <EyeIcon className="mr-2 h-4 w-4" />
                          Ver Detalle
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toast.success(`Descargando ${doc.archivoNombre}...`)}>
                          <DownloadIcon className="mr-2 h-4 w-4" />
                          Descargar archivo
                        </DropdownMenuItem>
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
              ))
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
              {selectedDoc && getEstadoBadge(selectedDoc.estado)}
            </div>
            <DialogTitle className="text-xl font-bold">{selectedDoc?.nombre}</DialogTitle>
            <DialogDescription>
              {selectedDoc?.tipo} • Versión {selectedDoc?.version} ({selectedDoc?.fecha})
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3 p-3 bg-muted/40 rounded-lg text-sm">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">Unidad de Gestión</p>
                <p className="font-medium mt-0.5">{selectedDoc?.unidadGestion}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">Área</p>
                <p className="font-medium mt-0.5">{selectedDoc?.area}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">Proceso Relacionado</p>
                <p className="font-medium mt-0.5 text-primary">{selectedDoc?.proceso}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold">Responsable</p>
                <p className="font-medium mt-0.5">{selectedDoc?.responsable}</p>
              </div>
            </div>

            <div className="p-3 border rounded-lg bg-card flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-destructive/10 text-destructive rounded font-bold text-xs uppercase">
                  PDF
                </div>
                <div>
                  <p className="text-sm font-semibold">{selectedDoc?.archivoNombre}</p>
                  <p className="text-xs text-muted-foreground">{selectedDoc?.archivoTamaño}</p>
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={() => toast.success(`Descargando ${selectedDoc?.archivoNombre}...`)}>
                <DownloadIcon className="h-4 w-4 mr-1" />
                Descargar
              </Button>
            </div>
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
        description="Esta acción eliminará el documento y sus versiones asociadas."
        onConfirm={handleDelete}
        isDangerous={true}
        isLoading={false}
      />
    </>
  )
}
