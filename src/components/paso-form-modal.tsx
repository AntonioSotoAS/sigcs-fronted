import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import type { PasoProceso } from "@/modules/proceso/types"
import toast from "react-hot-toast"

interface PasoFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: PasoProceso | null
  onSave: (data: { nombre: string; responsable?: string; descripcion?: string }) => void
}

export function PasoFormModal({ open, onOpenChange, initialData, onSave }: PasoFormModalProps) {
  const [nombre, setNombre] = useState("")
  const [responsable, setResponsable] = useState("")
  const [descripcion, setDescripcion] = useState("")

  useEffect(() => {
    if (open) {
      if (initialData) {
        setNombre(initialData.nombre || "")
        setResponsable(initialData.responsable || "")
        setDescripcion(initialData.descripcion || "")
      } else {
        setNombre("")
        setResponsable("")
        setDescripcion("")
      }
    }
  }, [open, initialData])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!nombre.trim()) {
      toast.error("El nombre de la actividad es requerido")
      return
    }

    onSave({
      nombre: nombre.trim(),
      responsable: responsable.trim() || undefined,
      descripcion: descripcion.trim() || undefined,
    })

    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-6">
        <DialogHeader className="pb-2 border-b">
          <DialogTitle className="text-lg font-bold">
            {initialData ? "Editar Actividad / Paso" : "Agregar Nueva Actividad / Paso"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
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
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="pasoResponsable">
                Responsable de la actividad (Opcional)
              </FieldLabel>
              <Input
                id="pasoResponsable"
                placeholder="Ej. Mesa de Partes / Usuario"
                value={responsable}
                onChange={(e) => setResponsable(e.target.value)}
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
            <Button type="submit">
              {initialData ? "Guardar cambios" : "Agregar paso"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
