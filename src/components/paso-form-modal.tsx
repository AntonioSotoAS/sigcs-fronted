import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { UserCombobox } from "@/components/user-combobox"
import type { PasoProceso } from "@/modules/proceso/types"
import toast from "react-hot-toast"

interface PasoFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: PasoProceso | null
  onSave: (data: { nombre: string; responsableId?: number; descripcion?: string }) => void
}

export function PasoFormModal({ open, onOpenChange, initialData, onSave }: PasoFormModalProps) {
  const [nombre, setNombre] = useState("")
  const [responsableId, setResponsableId] = useState<number | undefined>()
  const [descripcion, setDescripcion] = useState("")

  useEffect(() => {
    if (open) {
      if (initialData) {
        setNombre(initialData.nombre || "")
        const rId = typeof initialData.responsable === "object"
          ? initialData.responsable?.id
          : initialData.responsableId
        setResponsableId(rId)
        setDescripcion(initialData.descripcion || "")
      } else {
        setNombre("")
        setResponsableId(undefined)
        setDescripcion("")
      }
    }
  }, [open, initialData])

  const handleConfirm = () => {
    if (!nombre.trim()) {
      toast.error("El nombre de la actividad es requerido")
      return
    }

    onSave({
      nombre: nombre.trim(),
      responsableId,
      descripcion: descripcion.trim() || undefined,
    })

    onOpenChange(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && (e.target as HTMLElement).tagName !== "TEXTAREA") {
      e.preventDefault()
      e.stopPropagation()
      handleConfirm()
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-6">
        <DialogHeader className="pb-2 border-b">
          <DialogTitle className="text-lg font-bold">
            {initialData ? "Editar Actividad / Paso" : "Agregar Nueva Actividad / Paso"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Esta actividad se añadirá a la lista borrador. Se guardará permanentemente al pulsar <strong>"Guardar cambios"</strong> al final del formulario.
          </DialogDescription>
        </DialogHeader>

        <div onKeyDown={handleKeyDown} className="space-y-4 py-2">
          <FieldGroup className="space-y-4">
            <Field>
              <FieldLabel htmlFor="pasoNombre">
                Nombre de la actividad <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="pasoNombre"
                placeholder="Ej. Recepción de documentación"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                autoFocus
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="pasoResponsable">
                Responsable de la actividad (Opcional)
              </FieldLabel>
              <UserCombobox
                value={responsableId}
                onChange={setResponsableId}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="pasoDescripcion">
                Descripción breve (Opcional)
              </FieldLabel>
              <Textarea
                id="pasoDescripcion"
                placeholder="Describa la tarea o instrucciones del paso..."
                className="min-h-[80px]"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
              />
            </Field>
          </FieldGroup>

          <DialogFooter className="pt-4 border-t gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              className="bg-red-700 hover:bg-red-800 text-white font-semibold"
            >
              {initialData ? "Actualizar en la lista" : "Añadir paso a la lista"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
