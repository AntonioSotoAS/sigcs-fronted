import { useState, useEffect } from "react"
import type React from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import { useCreateProcesoMutation } from "@/modules/proceso/api/procesoApi"
import { useUploadMultipleMediaFilesMutation } from "@/modules/documento/api/documentoApi"
import { useGetUsuariosQuery } from "@/modules/usuario/api/usuarioApi"
import { useGetAreasQuery } from "@/modules/area/api/areaApi"
import type { PasoProceso } from "@/modules/proceso/types"
import toast from "react-hot-toast"

export function CreateProcesoForm({ className, ...props }: React.ComponentProps<"form">) {
  const navigate = useNavigate()
  const { data: usuarios = [] } = useGetUsuariosQuery()
  const { data: areas = [] } = useGetAreasQuery()
  const [createProceso, { isLoading: isCreating }] = useCreateProcesoMutation()
  const [uploadMultipleMediaFiles, { isLoading: isUploadingMedia }] = useUploadMultipleMediaFilesMutation()

  // Obtener el usuario actual y su rol
  const currentUser = (() => {
    try {
      const raw = localStorage.getItem("usuario")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })()

  // Form State
  const [nombre, setNombre] = useState("")
  const [version, setVersion] = useState("1.0")
  const [esPrincipal, setEsPrincipal] = useState(true)
  const [areaId, setAreaId] = useState<number | undefined>(() => {
    return currentUser?.area?.id
  })
  const [responsableId, setResponsableId] = useState<number | undefined>()
  const [objetivo, setObjetivo] = useState("")
  const [descripcion, setDescripcion] = useState("")
  const [activo, setActivo] = useState(true)

  const [pasos, setPasos] = useState<PasoProceso[]>([])

  // Formatos / Plantillas adjuntas
  const [realFormatFiles, setRealFormatFiles] = useState<File[]>([])
  const [selectedFormatFilesInfo, setSelectedFormatFilesInfo] = useState<
    Array<{ nombre: string; tamaño: string }>
  >([])

  // Modales
  const [isPasoModalOpen, setIsPasoModalOpen] = useState(false)
  const [editingPasoIndex, setEditingPasoIndex] = useState<number | null>(null)

  // Si solo hay una área disponible o no hay área seleccionada aún
  useEffect(() => {
    if (!areaId && areas.length > 0) {
      setAreaId(areas[0].id)
    }
  }, [areas, areaId])

  const handleFormatFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files)
      setRealFormatFiles((prev) => [...prev, ...filesArray])

      const newInfos = filesArray.map((file) => ({
        nombre: file.name,
        tamaño: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      }))
      setSelectedFormatFilesInfo((prev) => [...prev, ...newInfos])
      toast.success(`${filesArray.length} formato(s) seleccionado(s)`)
    }
  }

  const handleRemoveFormatFile = (index: number) => {
    setRealFormatFiles((prev) => prev.filter((_, i) => i !== index))
    setSelectedFormatFilesInfo((prev) => prev.filter((_, i) => i !== index))
  }

  // --- PASOS HANDLERS ---
  const handleOpenAddPaso = () => {
    setEditingPasoIndex(null)
    setIsPasoModalOpen(true)
  }

  const handleOpenEditPaso = (index: number) => {
    setEditingPasoIndex(index)
    setIsPasoModalOpen(true)
  }

  const handleSavePaso = (data: { nombre: string; responsableId?: number; descripcion?: string }) => {
    if (editingPasoIndex !== null) {
      const updated = [...pasos]
      updated[editingPasoIndex] = {
        ...updated[editingPasoIndex],
        ...data,
      }
      setPasos(updated)
      toast.success("Actividad actualizada")
    } else {
      setPasos((prev) => [
        ...prev,
        {
          orden: prev.length + 1,
          ...data,
        },
      ])
      toast.success("Actividad agregada")
    }
  }

  const handleRemovePaso = (index: number) => {
    setPasos((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((p, i) => ({ ...p, orden: i + 1 }))
    )
    toast.success("Actividad eliminada")
  }

  const getPasoResponsableName = (paso: PasoProceso) => {
    if (typeof paso.responsable === "object" && paso.responsable !== null) {
      return `${paso.responsable.nombres || ''} ${paso.responsable.apellidoPaterno || ''}`.trim()
    }
    if (paso.responsableId) {
      const u = usuarios.find((user) => user.id === paso.responsableId)
      if (u) return `${u.nombres} ${u.apellidoPaterno || ''}`.trim()
    }
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!nombre.trim()) {
      toast.error("Por favor ingresa el nombre del procedimiento (*)")
      return
    }

    if (!areaId) {
      toast.error("Por favor selecciona el área perteneciente (*)")
      return
    }

    try {
      let uploadedUrls: string[] = []
      if (realFormatFiles.length > 0) {
        toast.loading("Subiendo formatos...", { id: "saving-proceso" })
        const formData = new FormData()
        realFormatFiles.forEach((file) => {
          formData.append("files", file)
        })
        formData.append("path", "procesos/formatos")

        const mediaRes = await uploadMultipleMediaFiles(formData).unwrap()
        uploadedUrls = mediaRes.urls || mediaRes.files?.map((f: any) => f.url) || []
      }

      await createProceso({
        nombre: nombre.trim(),
        version: version.trim() || "1.0",
        esPrincipal,
        areaId: Number(areaId),
        responsableId: responsableId ? Number(responsableId) : undefined,
        objetivo: objetivo.trim() || undefined,
        descripcion: descripcion.trim() || undefined,
        pathFormatos: uploadedUrls,
        pasos: pasos.map((p) => ({
          orden: p.orden,
          nombre: p.nombre,
          descripcion: p.descripcion,
          responsableId: p.responsableId ? Number(p.responsableId) : undefined,
        })),
      }).unwrap()

      toast.success("¡Procedimiento creado exitosamente!", { id: "saving-proceso" })
      navigate("/inicio/procesos")
    } catch (error: any) {
      console.error("Error al crear procedimiento:", error)
      const msg = error?.data?.message || "Ocurrió un error al guardar el procedimiento"
      toast.error(msg, { id: "saving-proceso" })
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn("space-y-6 w-full", className)} {...props}>
      {/* SECCIÓN 1: INFORMACIÓN GENERAL */}
      <Card className="w-full">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">1</div>
            <CardTitle className="text-base">Información general</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-2">
          <FieldGroup>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="nombre">Nombre del procedimiento <span className="text-destructive">*</span></FieldLabel>
                <Input
                  id="nombre"
                  placeholder="ej: Mantenimiento Preventivo de Servidores"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="codigo">Código del procedimiento</FieldLabel>
                <div className="relative">
                  <Input
                    id="codigo"
                    placeholder="Autogenerado correlativo (ej: PR-001, PR-002)"
                    disabled
                    className="bg-muted/50 italic text-muted-foreground"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[11px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-medium">
                    <Sparkles className="h-3 w-3" />
                    Autogenerado correlativo
                  </div>
                </div>
              </Field>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <Field>
                <FieldLabel htmlFor="version">Versión</FieldLabel>
                <Input
                  id="version"
                  placeholder="1.0"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                />
              </Field>

              <div className="flex items-center space-x-2 pt-6">
                <Checkbox
                  id="esPrincipal"
                  checked={esPrincipal}
                  onCheckedChange={(checked) => setEsPrincipal(checked as boolean)}
                />
                <label htmlFor="esPrincipal" className="text-sm font-semibold leading-none cursor-pointer">
                  Versión principal (para selección en el sistema)
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="areaId">Área perteneciente <span className="text-destructive">*</span></FieldLabel>
                <AreaCombobox value={areaId} onChange={setAreaId} />
              </Field>

              <Field>
                <FieldLabel htmlFor="responsableId">Responsable del procedimiento</FieldLabel>
                <UserCombobox value={responsableId} onChange={setResponsableId} />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="objetivo">Objetivo del procedimiento</FieldLabel>
              <Textarea
                id="objetivo"
                placeholder="Describa el objetivo del procedimiento"
                value={objetivo}
                onChange={(e) => setObjetivo(e.target.value)}
                className="min-h-[70px]"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="descripcion">Descripción</FieldLabel>
              <Textarea
                id="descripcion"
                placeholder="Describa el procedimiento"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                className="min-h-[70px]"
              />
            </Field>

            <div className="flex items-center space-x-2 pt-2">
              <Checkbox
                id="activo"
                checked={activo}
                onCheckedChange={(checked) => setActivo(checked as boolean)}
              />
              <label htmlFor="activo" className="text-sm font-medium leading-none cursor-pointer">
                Procedimiento activo
              </label>
            </div>
          </FieldGroup>
        </CardContent>
      </Card>

      {/* SECCIÓN 2: ACTIVIDADES / PASOS */}
      <Card className="w-full">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">2</div>
            <CardTitle className="text-base">Actividades del procedimiento (Pasos)</CardTitle>
          </div>
          <Button type="button" onClick={handleOpenAddPaso} size="sm" className="gap-1.5 bg-red-700 hover:bg-red-800 text-white">
            <Plus className="h-4 w-4" />
            Agregar actividad
          </Button>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden w-full">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-16 text-center">Orden</TableHead>
                  <TableHead>Nombre de la actividad</TableHead>
                  <TableHead>Responsable</TableHead>
                  <TableHead>Descripción breve</TableHead>
                  <TableHead className="w-24 text-center">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pasos.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-20 text-center text-muted-foreground text-sm">
                      No hay actividades añadidas. Haz clic en "Agregar actividad".
                    </TableCell>
                  </TableRow>
                ) : (
                  pasos.map((paso, index) => {
                    const respName = getPasoResponsableName(paso)
                    return (
                      <TableRow key={index}>
                        <TableCell className="text-center font-semibold text-sm">{paso.orden}</TableCell>
                        <TableCell className="font-medium text-sm">{paso.nombre}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{respName || "—"}</TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[260px] truncate">{paso.descripcion || "—"}</TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-1">
                            <Button type="button" variant="ghost" size="icon-xs" onClick={() => handleOpenEditPaso(index)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button type="button" variant="ghost" size="icon-xs" onClick={() => handleRemovePaso(index)} className="text-destructive">
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* SECCIÓN 3: FORMATOS ADJUNTOS */}
      <Card className="w-full">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">3</div>
            <CardTitle className="text-base">Formatos y Plantillas de Trabajo (Opcional)</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-2">
          <div className="border-2 border-dashed rounded-lg p-6 text-center hover:bg-muted/50 transition-colors cursor-pointer relative">
            <input
              type="file"
              multiple
              onChange={handleFormatFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex flex-col items-center gap-2">
              <div className="p-3 bg-muted rounded-full">
                <UploadCloud className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium">Haz clic o arrastra formatos y plantillas adjuntas</p>
                <p className="text-xs text-muted-foreground mt-1">Soporta PDF, Word, Excel, ZIP u otros documentos</p>
              </div>
            </div>
          </div>

          {selectedFormatFilesInfo.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Formatos seleccionados ({selectedFormatFilesInfo.length})</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {selectedFormatFilesInfo.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 border rounded-lg bg-card text-sm">
                    <div className="flex items-center gap-2.5 truncate">
                      <Paperclip className="h-4 w-4 text-primary shrink-0" />
                      <div className="truncate">
                        <p className="font-medium text-foreground truncate">{file.nombre}</p>
                        <p className="text-xs text-muted-foreground">{file.tamaño}</p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:bg-destructive/10 shrink-0"
                      onClick={() => handleRemoveFormatFile(idx)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* MODAL PASOS */}
      <PasoFormModal
        open={isPasoModalOpen}
        onOpenChange={setIsPasoModalOpen}
        initialData={editingPasoIndex !== null ? pasos[editingPasoIndex] : null}
        onSave={handleSavePaso}
      />

      {/* BOTONES */}
      <div className="flex justify-end gap-3 pb-8">
        <Button type="button" variant="outline" onClick={() => navigate("/inicio/procesos")} disabled={isCreating || isUploadingMedia}>
          Cancelar
        </Button>
        <Button type="submit" className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold" disabled={isCreating || isUploadingMedia}>
          {isCreating || isUploadingMedia ? <Loader2 className="h-4 w-4 animate-spin" /> : <SaveIcon className="h-4 w-4" />}
          Guardar procedimiento
        </Button>
      </div>
    </form>
  )
}
