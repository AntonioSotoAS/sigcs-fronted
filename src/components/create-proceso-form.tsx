import { useState, useMemo } from "react"
import type React from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { useNavigate } from "react-router-dom"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Plus,
  Trash2,
  UploadCloud,
  Paperclip,
  Pencil,
  Loader2,
  Save as SaveIcon,
  Sparkles
} from "lucide-react"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { AreaCombobox } from "@/components/area-combobox"
import { UserCombobox } from "@/components/user-combobox"
import { PasoFormModal } from "@/components/paso-form-modal"
import { useCreateProcesoMutation, useGetProcesosQuery } from "@/modules/proceso/api/procesoApi"
import { useUploadMultipleMediaFilesMutation } from "@/modules/documento/api/documentoApi"
import { useGetUsuariosQuery } from "@/modules/usuario/api/usuarioApi"
import type { PasoProceso } from "@/modules/proceso/types"
import toast from "react-hot-toast"

export function CreateProcesoForm({ className, ...props }: React.ComponentProps<"form">) {
  const navigate = useNavigate()
  const { data: rawProcesos = [] } = useGetProcesosQuery()
  const procesos = useMemo(() => {
    if (!rawProcesos) return []
    return Array.isArray(rawProcesos) ? rawProcesos : ((rawProcesos as any).items || [])
  }, [rawProcesos])

  const { data: usuarios = [] } = useGetUsuariosQuery()
  const [createProceso, { isLoading: isCreating }] = useCreateProcesoMutation()
  const [uploadMultipleMediaFiles, { isLoading: isUploadingMedia }] = useUploadMultipleMediaFilesMutation()

  // Unidad de Gestión activa
  const activeUnidad = (() => {
    try {
      const raw = localStorage.getItem("active_unidad_gestion")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })()

  // Form State
  const [nombre, setNombre] = useState("")
  const [areaId, setAreaId] = useState<number | undefined>()
  const [responsableId, setResponsableId] = useState<number | undefined>()
  const [objetivo, setObjetivo] = useState("")
  const [descripcion, setDescripcion] = useState("")
  const [activo, setActivo] = useState(true)

  // Autogeneración de código por unidad activa
  const autoCodigo = (() => {
    const countInUnidad = activeUnidad
      ? procesos.filter((p: any) => p.unidadGestion?.id === activeUnidad.id || p.unidadGestionId === activeUnidad.id).length
      : procesos.length;
    return `PR-${String(countInUnidad + 1).padStart(3, "0")}`;
  })()

  const [pasos, setPasos] = useState<PasoProceso[]>([])

  // Formatos seleccionados
  const [realFormatFiles, setRealFormatFiles] = useState<File[]>([])
  const [selectedFormatFilesInfo, setSelectedFormatFilesInfo] = useState<
    Array<{ nombre: string; tamaño: string }>
  >([])

  // Modal para agregar/editar paso
  const [isPasoModalOpen, setPasoModalOpen] = useState(false)
  const [editingPasoIndex, setEditingPasoIndex] = useState<number | null>(null)
  const [editingPasoData, setEditingPasoData] = useState<PasoProceso | undefined>()

  const handleFormatFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files)
      setRealFormatFiles((prev) => [...prev, ...filesArray])

      const newFilesInfo = filesArray.map((f) => ({
        nombre: f.name,
        tamaño: `${(f.size / (1024 * 1024)).toFixed(2)} MB`,
      }))

      setSelectedFormatFilesInfo((prev) => [...prev, ...newFilesInfo])
    }
  }

  const handleRemoveFormatFile = (index: number) => {
    setSelectedFormatFilesInfo((prev) => prev.filter((_, i) => i !== index))
    setRealFormatFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleOpenAddPaso = () => {
    setEditingPasoIndex(null)
    setEditingPasoData(undefined)
    setPasoModalOpen(true)
  }

  const handleOpenEditPaso = (index: number) => {
    setEditingPasoIndex(index)
    setEditingPasoData(pasos[index])
    setPasoModalOpen(true)
  }

  const handleSavePaso = (pasoData: any) => {
    if (editingPasoIndex !== null) {
      const updated = [...pasos]
      updated[editingPasoIndex] = { ...pasoData, orden: editingPasoIndex + 1 }
      setPasos(updated)
    } else {
      setPasos((prev) => [...prev, { ...pasoData, orden: prev.length + 1 }])
    }
  }

  const handleRemovePaso = (index: number) => {
    const updated = pasos.filter((_, i) => i !== index).map((p, i) => ({ ...p, orden: i + 1 }))
    setPasos(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!nombre.trim() || !areaId) {
      toast.error("Por favor completa los campos obligatorios (*)")
      return
    }

    try {
      let pathFormatosUrls: string[] = []

      if (realFormatFiles.length > 0) {
        toast.loading("Subiendo archivos de formato...", { id: "uploading-formatos" })
        const formData = new FormData()
        realFormatFiles.forEach((file) => formData.append("files", file))
        formData.append("folder", "formatos")

        const uploadResults = await uploadMultipleMediaFiles(formData).unwrap()
        pathFormatosUrls = uploadResults.urls || []
        toast.success("Archivos de formato subidos con éxito", { id: "uploading-formatos" })
      }

      await createProceso({
        nombre: nombre.trim(),
        areaId,
        responsableId,
        objetivo: objetivo.trim() || undefined,
        descripcion: descripcion.trim() || undefined,
        activo,
        pathFormatos: pathFormatosUrls,
        pasos: pasos.map((p, index) => ({
          orden: index + 1,
          nombre: p.nombre,
          descripcion: p.descripcion,
          responsableId: p.responsableId,
        })),
      }).unwrap()

      toast.success("Procedimiento registrado exitosamente")
      navigate("/inicio/procesos")
    } catch (error: any) {
      console.error("Error al crear procedimiento:", error)
      const message = error?.data?.message || "Ocurrió un error al registrar el procedimiento."
      toast.error(message)
    }
  }

  const isSubmitting = isCreating || isUploadingMedia

  return (
    <form onSubmit={handleSubmit} className={cn("space-y-6 w-full ", className)} {...props}>
      <Card className="shadow-xs border bg-card">
        <CardHeader className="border-b bg-muted/20">
          <CardTitle className="text-base font-bold flex items-center justify-between">
            <span>Información General del Procedimiento</span>
            <Badge variant="outline" className="font-mono text-xs bg-red-50 text-red-700 border-red-200">
              <Sparkles className="h-3 w-3 mr-1" />
              Código: {autoCodigo}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <FieldGroup className="space-y-4">
            <Field>
              <FieldLabel htmlFor="nombre" className="text-xs font-semibold uppercase">
                Nombre del procedimiento <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="nombre"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Procedimiento de Control de Documentos"
                required
                disabled={isSubmitting}
              />
            </Field>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="areaId" className="text-xs font-semibold uppercase">
                  Área perteneciente <span className="text-destructive">*</span>
                </FieldLabel>
                <AreaCombobox value={areaId} onChange={setAreaId} disabled={isSubmitting} />
              </Field>

              <Field>
                <FieldLabel htmlFor="responsableId" className="text-xs font-semibold uppercase">
                  Responsable del procedimiento
                </FieldLabel>
                <UserCombobox value={responsableId} onChange={setResponsableId} disabled={isSubmitting} />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="objetivo" className="text-xs font-semibold uppercase">
                Objetivo
              </FieldLabel>
              <Textarea
                id="objetivo"
                value={objetivo}
                onChange={(e) => setObjetivo(e.target.value)}
                placeholder="Describa el objetivo principal del procedimiento..."
                rows={2}
                disabled={isSubmitting}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="descripcion" className="text-xs font-semibold uppercase">
                Descripción / Alcance
              </FieldLabel>
              <Textarea
                id="descripcion"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Detalle el alcance, áreas aplicables o resumen del procedimiento..."
                rows={3}
                disabled={isSubmitting}
              />
            </Field>

            <div className="flex items-center space-x-2 pt-2">
              <Checkbox
                id="activo"
                checked={activo}
                onCheckedChange={(checked) => setActivo(Boolean(checked))}
                disabled={isSubmitting}
              />
              <label htmlFor="activo" className="text-xs font-medium cursor-pointer">
                Procedimiento activo en la Unidad de Gestión
              </label>
            </div>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card className="shadow-xs border bg-card">
        <CardHeader className="border-b bg-muted/20 flex flex-row items-center justify-between">
          <CardTitle className="text-base font-bold">Plantillas y Formatos Adjuntos</CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <Field>
            <div className="relative border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center text-center bg-muted/10 hover:bg-muted/20 transition-colors">
              <input
                type="file"
                multiple
                accept=".pdf,.docx,.xlsx,.doc,.xls"
                onChange={handleFormatFileChange}
                disabled={isSubmitting}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full disabled:cursor-not-allowed"
              />
              <UploadCloud className="h-8 w-8 text-muted-foreground mb-2" />
              <p className="text-sm font-semibold text-foreground">
                Seleccione formatos o plantillas de trabajo para este procedimiento
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">Formatos permitidos: PDF, DOCX, XLSX</p>
            </div>
          </Field>

          {selectedFormatFilesInfo.length > 0 && (
            <div className="space-y-2 pt-2">
              {selectedFormatFilesInfo.map((info, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-md bg-muted/30 border text-xs">
                  <div className="flex items-center gap-2">
                    <Paperclip className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-foreground">{info.nombre}</span>
                    <span className="text-muted-foreground">({info.tamaño})</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => handleRemoveFormatFile(idx)}
                    disabled={isSubmitting}
                    className="text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-xs border bg-card">
        <CardHeader className="border-b bg-muted/20 flex flex-row items-center justify-between">
          <CardTitle className="text-base font-bold">Actividades / Pasos Secuenciales ({pasos.length})</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleOpenAddPaso}
            disabled={isSubmitting}
            className="gap-1.5 font-semibold text-xs border-red-700 text-red-700 hover:bg-red-50"
          >
            <Plus className="h-4 w-4" />
            Agregar Paso
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {pasos.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-xs">
              No se han agregado actividades secuenciales. Haz clic en "Agregar Paso" para estructurar el procedimiento.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="w-16 text-center">Orden</TableHead>
                  <TableHead>Nombre del Paso</TableHead>
                  <TableHead>Responsable</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead className="w-24 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pasos.map((paso, index) => {
                  const respUser = usuarios.find((u) => u.id === paso.responsableId)
                  return (
                    <TableRow key={index}>
                      <TableCell className="text-center font-bold text-xs">{paso.orden}</TableCell>
                      <TableCell className="font-semibold text-xs">{paso.nombre}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {respUser ? `${respUser.nombres} ${respUser.apellidoPaterno || ''}` : "—"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground line-clamp-1">{paso.descripcion || "—"}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleOpenEditPaso(index)}
                            disabled={isSubmitting}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleRemovePaso(index)}
                            disabled={isSubmitting}
                            className="text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={() => navigate("/inicio/procesos")} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting} className="bg-red-700 hover:bg-red-800 text-white gap-2 font-semibold px-6">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Guardando...</span>
            </>
          ) : (
            <>
              <SaveIcon className="h-4 w-4" />
              <span>Guardar Procedimiento</span>
            </>
          )}
        </Button>
      </div>

      <PasoFormModal
        open={isPasoModalOpen}
        onOpenChange={setPasoModalOpen}
        onSave={handleSavePaso}
        initialData={editingPasoData}
      />
    </form>
  )
}
