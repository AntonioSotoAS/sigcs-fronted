import {useEffect} from 'react';
import {errorMensaje} from '@/modules/archivos/archivoLogic';
import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Calendar, Plus, Trash2, CheckCircle2 } from "lucide-react"
import { TareaFormModal, type TareaFormData } from "@/components/tarea-form-modal"
import { TareaSemaforoBadge } from "@/components/tarea-semaforo-badge"
import toast from "react-hot-toast"

export interface CronogramaFormData {
  id?: number
  titulo: string
  descripcion?: string
  tareas: TareaFormData[]
}

interface CronogramaFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (cronograma: CronogramaFormData) => unknown | Promise<unknown>
}

export function CronogramaFormModal({ open, onOpenChange, onSave }: CronogramaFormModalProps) {
  const [busy,setBusy]=useState(false);
  useEffect(()=>{if(!open){setTitulo('');setDescripcion('');setTareas([]);}},[open]);
  const [titulo, setTitulo] = useState("")
  const [descripcion, setDescripcion] = useState("")
  const [tareas, setTareas] = useState<TareaFormData[]>([])

  // Modal interno para agregar sub-tarea al cronograma
  const [isSubTareaModalOpen, setIsSubTareaModalOpen] = useState(false)

  const handleAddSubTarea = (tarea: TareaFormData) => {
    setTareas((prev) => [...prev, tarea])
    toast.success("Sub-tarea agregada al cronograma")
  }

  const handleRemoveSubTarea = (index: number) => {
    setTareas((prev) => prev.filter((_, i) => i !== index))
  }

  const handleConfirm = async () => {
    if (!titulo.trim()) {
      toast.error("Por favor ingresa el título del cronograma (*)")
      return
    }

    if (tareas.length === 0) {
      toast.error("Agrega al menos una tarea con fecha límite al cronograma (*)")
      return
    }

    setBusy(true);
    try { await onSave({
      titulo: titulo.trim(),
      descripcion: descripcion.trim() || undefined,
      tareas,
    })

    setTitulo("")
    setDescripcion("")
    setTareas([])
    onOpenChange(false)
    }catch(e){toast.error(errorMensaje(e));}finally{setBusy(false);}
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold text-foreground">
              <Calendar className="h-5 w-5 text-red-600" />
              Crear Nuevo Cronograma de Trabajo
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Define el plan (ej. Mantenimiento 2026) y agrega las tareas programadas con sus fechas límite.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            <FieldGroup className="space-y-4">
              <Field>
                <FieldLabel className="text-xs font-semibold uppercase">
                  Título del Cronograma <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ej: Plan de Mantenimiento Preventivo 2026"
                />
              </Field>

              <Field>
                <FieldLabel className="text-xs font-semibold uppercase">Descripción del Plan</FieldLabel>
                <Textarea
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  placeholder="Detalles u objetivos de este cronograma de trabajo..."
                  className="min-h-[60px]"
                />
              </Field>
            </FieldGroup>

            {/* TABLA DE SUB-TAREAS DEL CRONOGRAMA */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-red-600" />
                  Tareas Programadas ({tareas.length})
                </p>
                <Button
                  type="button"
                  size="xs"
                  onClick={() => setIsSubTareaModalOpen(true)}
                  className="gap-1 bg-red-700 hover:bg-red-800 text-white font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar Tarea con Fecha Límite
                </Button>
              </div>

              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Sub-tarea</TableHead>
                      <TableHead>Fecha Límite</TableHead>
                      <TableHead>Semáforo</TableHead>
                      <TableHead className="w-16 text-center">Acción</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tareas.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-16 text-center text-muted-foreground text-xs">
                          No hay sub-tareas agregadas a este cronograma. Presiona "+ Agregar Tarea con Fecha Límite".
                        </TableCell>
                      </TableRow>
                    ) : (
                      tareas.map((t, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-semibold text-xs">{t.nombre}</TableCell>
                          <TableCell className="text-xs font-medium">
                            {t.fechaLimite ? new Date(t.fechaLimite).toLocaleDateString("es-PE") : "—"}
                          </TableCell>
                          <TableCell>
                            <TareaSemaforoBadge estado={t.estado} fechaLimite={t.fechaLimite} />
                          </TableCell>
                          <TableCell className="text-center">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => handleRemoveSubTarea(idx)}
                              className="text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="button" disabled={busy} onClick={()=>void handleConfirm()} className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold">
                <Calendar className="h-4 w-4" />
                Guardar Cronograma
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL PARA MÚLTIPLES TAREAS DEL CRONOGRAMA */}
      <TareaFormModal
        open={isSubTareaModalOpen}
        onOpenChange={setIsSubTareaModalOpen}
        onSave={handleAddSubTarea}
      />
    </>
  )
}
