import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MoreHorizontalIcon, PencilIcon, Trash2Icon, Loader2, PlusIcon, FileType } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  useGetTiposDocumentoQuery,
  useDeleteTipoDocumentoMutation,
} from "@/modules/tipo-documento/api/tipoDocumentoApi"
import { TipoDocumentoFormModal } from "./tipo-documento-form-modal"
import type { TipoDocumento } from "@/modules/tipo-documento/types"
import toast from "react-hot-toast"

export function TiposDocumentoTable() {
  const { data: tipos = [], isLoading, isError } = useGetTiposDocumentoQuery()
  const [deleteTipo, { isLoading: isDeleting }] = useDeleteTipoDocumentoMutation()

  const [tipoToDelete, setTipoToDelete] = useState<number | null>(null)
  const [selectedTipo, setSelectedTipo] = useState<TipoDocumento | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handleOpenCreate = () => {
    setSelectedTipo(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (tipo: TipoDocumento) => {
    setSelectedTipo(tipo)
    setIsModalOpen(true)
  }

  const confirmDelete = async () => {
    if (tipoToDelete === null) return
    try {
      await deleteTipo(tipoToDelete).unwrap()
      toast.success("Tipo de documento eliminado exitosamente")
    } catch (error: any) {
      console.error("Error al eliminar tipo de documento:", error)
      const errorMessage = error?.data?.message || "Hubo un error al eliminar"
      toast.error(errorMessage)
    } finally {
      setTipoToDelete(null)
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
        <p className="text-destructive">Error al cargar los tipos de documento. Intenta nuevamente.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={handleOpenCreate} className="gap-2 bg-red-700 hover:bg-red-800 text-white">
          <PlusIcon className="h-4 w-4" />
          Nuevo Tipo de Documento
        </Button>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">ID</TableHead>
              <TableHead>Nombre del Tipo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tipos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                  No hay tipos de documento registrados.
                </TableCell>
              </TableRow>
            ) : (
              tipos.map((tipo) => (
                <TableRow key={tipo.id} className="group">
                  <TableCell className="font-mono text-sm font-medium">{tipo.id}</TableCell>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <FileType className="h-4 w-4 text-primary shrink-0" />
                      <span>{tipo.nombre}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={tipo.activo ? "default" : "secondary"}>
                      {tipo.activo ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger>
                        <Button variant="ghost" className="h-8 w-8 p-0" disabled={isDeleting}>
                          <span className="sr-only">Abrir menú</span>
                          <MoreHorizontalIcon className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleOpenEdit(tipo)}>
                          <PencilIcon className="mr-2 h-4 w-4" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                          onClick={() => setTipoToDelete(tipo.id)}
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

      {/* MODAL CREAR / EDITAR TIPO DE DOCUMENTO */}
      <TipoDocumentoFormModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        initialData={selectedTipo}
      />

      {/* DIÁLOGO DE CONFIRMACIÓN DE ELIMINACIÓN */}
      <ConfirmDialog
        open={tipoToDelete !== null}
        onOpenChange={(open) => !open && setTipoToDelete(null)}
        title="¿Eliminar Tipo de Documento?"
        description="Esta acción eliminará la categoría del tipo de documento."
        onConfirm={confirmDelete}
        isDangerous={true}
        isLoading={isDeleting}
      />
    </div>
  )
}
