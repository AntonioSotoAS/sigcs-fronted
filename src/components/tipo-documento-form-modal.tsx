import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { useCreateTipoDocumentoMutation, useUpdateTipoDocumentoMutation } from "@/modules/tipo-documento/api/tipoDocumentoApi"
import type { TipoDocumento } from "@/modules/tipo-documento/types"
import { Loader2 } from "lucide-react"
import toast from "react-hot-toast"

interface TipoDocumentoFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: TipoDocumento | null
}

export function TipoDocumentoFormModal({ open, onOpenChange, initialData }: TipoDocumentoFormModalProps) {
  const [nombre, setNombre] = useState("")
  const [activo, setActivo] = useState(true)

  const [createTipo, { isLoading: isCreating }] = useCreateTipoDocumentoMutation()
  const [updateTipo, { isLoading: isUpdating }] = useUpdateTipoDocumentoMutation()
  const isLoading = isCreating || isUpdating

  useEffect(() => {
    if (open) {
      if (initialData) {
        setNombre(initialData.nombre || "")
        setActivo(initialData.activo)
      } else {
        setNombre("")
        setActivo(true)
      }
    }
  }, [open, initialData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!nombre.trim()) {
      toast.error("El nombre del tipo de documento es requerido")
      return
    }

    try {
      if (initialData) {
        await updateTipo({
          id: initialData.id,
          data: { nombre: nombre.trim(), activo },
        }).unwrap()
        toast.success("Tipo de documento actualizado exitosamente")
      } else {
        await createTipo({
          nombre: nombre.trim(),
          activo,
        }).unwrap()
        toast.success("Tipo de documento creado exitosamente")
      }
      onOpenChange(false)
    } catch (error: any) {
      console.error("Error al guardar tipo de documento:", error)
      const message = error?.data?.message || "Ocurrió un error al guardar"
      toast.error(Array.isArray(message) ? message.join(", ") : message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-6">
        <DialogHeader className="pb-2 border-b">
          <DialogTitle className="text-lg font-bold">
            {initialData ? "Editar Tipo de Documento" : "Nuevo Tipo de Documento"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <FieldGroup className="space-y-4">
            <Field>
              <FieldLabel htmlFor="tipoNombre">
                Nombre del Tipo de Documento <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="tipoNombre"
                placeholder="Ej. Lineamiento, Procedimiento, Manual"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                autoFocus
                required
                disabled={isLoading}
              />
            </Field>

            <div className="flex items-center space-x-2 pt-2">
              <Checkbox
                id="tipoActivo"
                checked={activo}
                onCheckedChange={(checked) => setActivo(checked as boolean)}
                disabled={isLoading}
              />
              <label
                htmlFor="tipoActivo"
                className="text-sm font-medium leading-none cursor-pointer"
              >
                Tipo de Documento Activo
              </label>
            </div>
          </FieldGroup>

          <DialogFooter className="pt-4 border-t gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading} className="gap-2">
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {initialData ? "Guardar cambios" : "Crear tipo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
