import {errorMensaje} from '@/modules/archivos/archivoLogic';
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { UserCombobox } from "@/components/user-combobox"
import { DatePicker } from "@/components/ui/date-picker"
import { Calendar, Save, Plus } from "lucide-react"
import toast from "react-hot-toast"

export interface TareaFormData {
  id?: number
  nombre: string
  descripcion?: string
  fechaInicio?: string
  fechaLimite?: string
  estado?: string
  responsableId?: number
}

interface TareaFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: TareaFormData | null
  onSave: (data: TareaFormData) => unknown | Promise<unknown>
}

export function TareaFormModal({ open, onOpenChange, initialData, onSave }: TareaFormModalProps) {
  const [busy,setBusy]=useState(false);
  const [nombre, setNombre] = useState("")
  const [descripcion, setDescripcion] = useState("")
  const [fechaInicio, setFechaInicio] = useState("")
  const [fechaLimite, setFechaLimite] = useState("")
  const [estado, setEstado] = useState("PENDIENTE")
  const [responsableId, setResponsableId] = useState<number | undefined>()

  useEffect(() => {
    if (initialData) {
      setNombre(initialData.nombre || "")
      setDescripcion(initialData.descripcion || "")
      setFechaInicio(initialData.fechaInicio ? String(initialData.fechaInicio).split("T")[0] : "")
      setFechaLimite(initialData.fechaLimite ? String(initialData.fechaLimite).split("T")[0] : "")
      setEstado(initialData.estado || "PENDIENTE")
      setResponsableId(initialData.responsableId)
    } else {
      setNombre("")
      setDescripcion("")
      setFechaInicio("")
      setFechaLimite("")
      setEstado("PENDIENTE")
      setResponsableId(undefined)
    }
  }, [initialData, open])

  const handleConfirm = async () => {
    if (!nombre.trim()) {
      toast.error("Por favor ingresa el nombre de la tarea (*)")
      return
    }

    if(nombre.trim().length>150){toast.error('El nombre admite hasta 150 caracteres.');return;}
    if(fechaInicio&&fechaLimite&&fechaInicio>fechaLimite){toast.error('La fecha límite debe ser igual o posterior al inicio.');return;}
    setBusy(true);
    try { await onSave({
      id: initialData?.id,
      nombre: nombre.trim(),
      descripcion: descripcion.trim() || undefined,
      fechaInicio: fechaInicio || undefined,
      fechaLimite: fechaLimite || undefined,
      estado,
      responsableId,
    })

    onOpenChange(false)
    }catch(e){toast.error(errorMensaje(e));}finally{setBusy(false);}
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <Calendar className="h-5 w-5 text-red-600" />
            {initialData ? "Editar Tarea / Requerimiento" : "Agregar Nueva Tarea"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Define la tarea, el responsable y opcionalmente la fecha límite para seguimiento.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <FieldGroup className="space-y-4">
            <Field>
              <FieldLabel className="text-xs font-semibold uppercase">
                Nombre de la Tarea <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                maxLength={150} disabled={busy}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Elaborar informe final de auditoría"
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field>
                <FieldLabel className="text-xs font-semibold uppercase">Fecha Inicio</FieldLabel>
                <DatePicker
                  value={fechaInicio}
                  onChange={setFechaInicio}
                  placeholder="Seleccionar inicio..."
                />
              </Field>

              <Field>
                <FieldLabel className="text-xs font-semibold uppercase">
                  Fecha Límite <span className="text-xs text-muted-foreground font-normal">(Opcional)</span>
                </FieldLabel>
                <DatePicker
                  value={fechaLimite}
                  onChange={setFechaLimite}
                  placeholder="Seleccionar límite..."
                />
              </Field>
            </div>

            <Field>
              <FieldLabel className="text-xs font-semibold uppercase">Responsable de la Tarea</FieldLabel>
              <UserCombobox value={responsableId} onChange={setResponsableId} />
            </Field>

            <Field>
              <FieldLabel className="text-xs font-semibold uppercase">Descripción / Instrucciones</FieldLabel>
              <Textarea
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Detalla las instrucciones o requerimientos para cerrar esta tarea..."
                className="min-h-[70px]"
              />
            </Field>
          </FieldGroup>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" disabled={busy} onClick={()=>void handleConfirm()} className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold">
              {initialData ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {initialData ? "Guardar cambios" : "Agregar Tarea"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
