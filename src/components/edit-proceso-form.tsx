import { useState, useEffect } from "react"
import type React from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { useNavigate } from "react-router-dom"
import { PlusIcon, Pencil, Trash2, SaveIcon, Loader2, ChevronUp, ChevronDown, UploadCloud, Paperclip, Eye } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { AreaCombobox } from "@/components/area-combobox"
import { UserCombobox } from "@/components/user-combobox"
import { useGetProcesoQuery, useUpdateProcesoMutation } from "@/modules/proceso/api/procesoApi"
import { useUploadMultipleMediaFilesMutation } from "@/modules/documento/api/documentoApi"
import { useGetUsuariosQuery } from "@/modules/usuario/api/usuarioApi"
import { PasoFormModal } from "@/components/paso-form-modal"
import type { PasoProceso } from "@/modules/proceso/types"
import toast from "react-hot-toast"

interface EditProcesoFormProps extends React.ComponentProps<"form"> {
  procesoId: number
}

export function EditProcesoForm({ procesoId, className, ...props }: EditProcesoFormProps) {
  const navigate = useNavigate()
  const { data: proceso, isLoading: isFetching, isError } = useGetProcesoQuery(procesoId)
  const { data: usuarios = [] } = useGetUsuariosQuery()
  const [updateProceso, { isLoading: isUpdating }] = useUpdateProcesoMutation()
  const [uploadMultipleMediaFiles, { isLoading: isUploadingMedia }] = useUploadMultipleMediaFilesMutation()

  const [nombre, setNombre] = useState("")
  const [codigo, setCodigo] = useState("")
  const [version, setVersion] = useState("1.0")
  const [esPrincipal, setEsPrincipal] = useState(true)
  const [areaId, setAreaId] = useState<number | undefined>()
  const [responsableId, setResponsableId] = useState<number | undefined>()
  const [objetivo, setObjetivo] = useState("")
  const [descripcion, setDescripcion] = useState("")
  const [activo, setActivo] = useState(true)

  const [pasos, setPasos] = useState<PasoProceso[]>([])

  // Formatos / Plantillas adjuntas existentes y nuevos
  const [existingFormats, setExistingFormats] = useState<string[]>([])
  const [newFormatFiles, setNewFormatFiles] = useState<File[]>([])
  const [selectedNewFormatFilesInfo, setSelectedNewFormatFilesInfo] = useState<
    Array<{ nombre: string; tamaño: string }>
  >([])

  // Estado del modal de paso/actividad
  const [isPasoModalOpen, setIsPasoModalOpen] = useState(false)
  const [editingPasoIndex, setEditingPasoIndex] = useState<number | null>(null)

  useEffect(() => {
    if (proceso) {
      setNombre(proceso.nombre || "")
      setCodigo(proceso.codigo || "")
      setVersion(proceso.version || "1.0")
      setEsPrincipal(proceso.esPrincipal ?? true)
      setAreaId(proceso.area?.id)
      setResponsableId(proceso.responsable?.id)
      setObjetivo(proceso.objetivo || "")
      setDescripcion(proceso.descripcion || "")
      setActivo(proceso.activo)
      setExistingFormats(proceso.pathFormatos || [])
      if (proceso.pasos) {
        setPasos(proceso.pasos.map((p, i) => ({ ...p, orden: i + 1 })))
      }
    }
  }, [proceso])

  const handleRemoveExistingFormat = (index: number) => {
    setExistingFormats((prev) => prev.filter((_, i) => i !== index))
    toast.success("Formato removido de la lista. Guarda los cambios para confirmar.")
  }

  const handleNewFormatFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files)
      setNewFormatFiles((prev) => [...prev, ...filesArray])

      const newInfos = filesArray.map((file) => ({
        nombre: file.name,
        tamaño: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      }))
      setSelectedNewFormatFilesInfo((prev) => [...prev, ...newInfos])
      toast.success(`${filesArray.length} nuevo(s) formato(s) seleccionado(s)`)
    }
  }

  const handleRemoveNewFormatFile = (index: number) => {
    setNewFormatFiles((prev) => prev.filter((_, i) => i !== index))
    setSelectedNewFormatFilesInfo((prev) => prev.filter((_, i) => i !== index))
  }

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

  const movePasoUp = (index: number) => {
    if (index === 0) return
    const updated = [...pasos]
    const temp = updated[index]
    updated[index] = updated[index - 1]
    updated[index - 1] = temp
    setPasos(updated.map((p, i) => ({ ...p, orden: i + 1 })))
  }

  const movePasoDown = (index: number) => {
    if (index === pasos.length - 1) return
    const updated = [...pasos]
    const temp = updated[index]
    updated[index] = updated[index + 1]
    updated[index + 1] = temp
    setPasos(updated.map((p, i) => ({ ...p, orden: i + 1 })))
  }

  const getPasoResponsableName = (paso: PasoProceso) => {
    if (typeof paso.responsable === "object" && paso.responsable !== null) {
      return `${paso.responsable.nombres || ''} ${paso.responsable.apellidoPaterno || ''}`.trim()
    }
    if (typeof (paso.responsable as any) === "string" && (paso.responsable as any).trim()) {
      return paso.responsable as any
    }
    if (paso.responsableId) {
      const u = usuarios.find((user) => user.id === paso.responsableId)
      if (u) return `${u.nombres} ${u.apellidoPaterno || ''}`.trim()
    }
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!nombre.trim() || !codigo.trim() || !areaId) {
      toast.error("Por favor completa todos los campos requeridos (*)")
      return
    }

    try {
      let newlyUploadedUrls: string[] = []
      if (newFormatFiles.length > 0) {
        toast.loading("Subiendo nuevos formatos...", { id: "updating-proceso" })
        const formData = new FormData()
        newFormatFiles.forEach((file) => {
          formData.append("files", file)
        })
        formData.append("path", `procesos/${procesoId}`)

        const mediaRes = await uploadMultipleMediaFiles(formData).unwrap()
        newlyUploadedUrls = mediaRes.urls || mediaRes.files?.map((f) => f.url) || []
      }

      const finalPathFormatos = [...existingFormats, ...newlyUploadedUrls]

      await updateProceso({
        id: procesoId,
        data: {
          codigo,
          nombre,
          version: version || "1.0",
          esPrincipal,
          areaId,
          responsableId,
          objetivo: objetivo || undefined,
          descripcion: descripcion || undefined,
          pathFormatos: finalPathFormatos,
          activo,
          pasos: pasos.length > 0 ? pasos : [],
        },
      }).unwrap()

      toast.success("Proceso actualizado exitosamente", { id: "updating-proceso" })
      navigate("/inicio/procesos")
    } catch (error: any) {
      console.error("Error al actualizar proceso:", error)
      const message = error?.data?.message || "Ocurrió un error al actualizar el proceso"
      toast.error(Array.isArray(message) ? message.join(", ") : message, { id: "updating-proceso" })
    }
  }

  if (isFetching) {
    return (
      <Card className="w-full max-w-5xl mx-auto flex justify-center items-center h-64 border rounded-md">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </Card>
    )
  }

  if (isError || !proceso) {
    return (
      <Card className="w-full max-w-5xl mx-auto flex flex-col justify-center items-center h-64 gap-4 border rounded-md">
        <p className="text-destructive font-medium">Error al cargar la información del proceso.</p>
        <Button variant="outline" onClick={() => navigate("/inicio/procesos")}>
          Volver a la lista
        </Button>
      </Card>
    )
  }

  return (
    <form onSubmit={handleSubmit} className={cn("w-full max-w-5xl mx-auto flex flex-col gap-6", className)} {...props}>

      {/* SECCIÓN 1: INFORMACIÓN GENERAL */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">1</div>
            <CardTitle className="text-base">Información general</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            {/* Fila 1: Nombre + Código */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="nombre">Nombre del procedimiento <span className="text-destructive">*</span></FieldLabel>
                <Input
                  id="nombre"
                  name="nombre"
                  placeholder="Ingrese el nombre del procedimiento"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="codigo">Código del procedimiento <span className="text-destructive">*</span></FieldLabel>
                <Input
                  id="codigo"
                  name="codigo"
                  placeholder="PR-001"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  required
                />
              </Field>
            </div>

            {/* Fila 2: Versión + Versión Principal */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="version">Versión del procedimiento</FieldLabel>
                <Input
                  id="version"
                  name="version"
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
                <label
                  htmlFor="esPrincipal"
                  className="text-sm font-medium leading-none cursor-pointer"
                >
                  Versión principal (para selección en el sistema)
                </label>
              </div>
            </div>

            {/* Fila 3: Área con Combobox */}
            <Field>
              <FieldLabel htmlFor="areaId">Área <span className="text-destructive">*</span></FieldLabel>
              <AreaCombobox value={areaId} onChange={setAreaId} disabled={isUpdating || isUploadingMedia} />
            </Field>

            {/* Fila 4: Responsable con UserCombobox */}
            <Field>
              <FieldLabel htmlFor="responsable">Responsable del Procedimiento (Opcional)</FieldLabel>
              <UserCombobox value={responsableId} onChange={setResponsableId} disabled={isUpdating || isUploadingMedia} />
            </Field>

            {/* Fila 5: Objetivo */}
            <Field>
              <FieldLabel htmlFor="objetivo">Objetivo del procedimiento</FieldLabel>
              <Input
                id="objetivo"
                name="objetivo"
                placeholder="Describa el objetivo principal del procedimiento"
                value={objetivo}
                onChange={(e) => setObjetivo(e.target.value)}
              />
            </Field>

            {/* Fila 6: Descripción */}
            <Field>
              <FieldLabel htmlFor="descripcion">Descripción</FieldLabel>
              <Textarea
                id="descripcion"
                name="descripcion"
                placeholder="Describa el procedimiento, su alcance, entradas, salidas y otros detalles relevantes"
                className="min-h-[100px]"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
              />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      {/* SECCIÓN 2: PASOS / ACTIVIDADES */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">2</div>
              <CardTitle className="text-base">Pasos / actividades del procedimiento</CardTitle>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleOpenAddPaso}
              className="gap-1.5"
            >
              <PlusIcon className="h-4 w-4" />
              Agregar actividad
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-2">

          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="w-20 text-center">Orden</TableHead>
                  <TableHead>Nombre de la actividad</TableHead>
                  <TableHead>Responsable</TableHead>
                  <TableHead>Descripción breve</TableHead>
                  <TableHead className="w-24 text-center">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pasos.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground text-sm">
                      No hay actividades añadidas. Haz clic en "Agregar actividad" para añadir pasos al proceso.
                    </TableCell>
                  </TableRow>
                ) : (
                  pasos.map((paso, index) => {
                    const respName = getPasoResponsableName(paso)
                    return (
                      <TableRow key={index} className="group">
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <div className="flex flex-col">
                              <Button
                                type="button"
                                variant="ghost"
                                className="h-4 w-4 p-0 text-muted-foreground hover:text-foreground disabled:opacity-30"
                                disabled={index === 0}
                                onClick={() => movePasoUp(index)}
                                title="Mover arriba"
                              >
                                <ChevronUp className="h-3 w-3" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                className="h-4 w-4 p-0 text-muted-foreground hover:text-foreground disabled:opacity-30"
                                disabled={index === pasos.length - 1}
                                onClick={() => movePasoDown(index)}
                                title="Mover abajo"
                              >
                                <ChevronDown className="h-3 w-3" />
                              </Button>
                            </div>
                            <span className="font-semibold text-sm w-4 text-center">{paso.orden}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium text-sm">{paso.nombre}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{respName || <span className="italic">—</span>}</TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[260px] truncate">{paso.descripcion || <span className="italic">—</span>}</TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              className="h-7 w-7 text-muted-foreground hover:text-foreground"
                              onClick={() => handleOpenEditPaso(index)}
                              title="Editar actividad"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              onClick={() => handleRemovePaso(index)}
                              title="Eliminar actividad"
                            >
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

      {/* SECCIÓN 3: FORMATOS / PLANTILLAS ADJUNTAS */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">3</div>
            <CardTitle className="text-base">Formatos y Plantillas de Trabajo</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-2">
          {/* Formatos existentes */}
          {existingFormats.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Formatos Actuales ({existingFormats.length})</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {existingFormats.map((url, idx) => {
                  const filename = url.split("/").pop() || `Formato ${idx + 1}`
                  return (
                    <div key={idx} className="flex items-center justify-between p-3 border rounded-lg bg-card text-sm">
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        <Paperclip className="h-4 w-4 text-primary shrink-0" />
                        <span className="font-medium text-foreground truncate">{filename}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                          onClick={() => {
                            const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3007/api').replace(/\/+$/, '')
                            const fullUrl = url.startsWith("http") ? url : `${baseUrl}${url.startsWith("/") ? url : `/${url}`}`
                            window.open(fullUrl, "_blank")
                          }}
                          title="Ver formato"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10 shrink-0"
                          onClick={() => handleRemoveExistingFormat(idx)}
                          title="Eliminar formato de este proceso"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Zona de subida de nuevos formatos */}
          <div className="border-2 border-dashed rounded-lg p-6 text-center hover:bg-muted/50 transition-colors cursor-pointer relative">
            <input
              type="file"
              multiple
              onChange={handleNewFormatFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex flex-col items-center gap-2">
              <div className="p-3 bg-muted rounded-full">
                <UploadCloud className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium">Haz clic o arrastra nuevos formatos para subir o reemplazar</p>
                <p className="text-xs text-muted-foreground mt-1">Soporta PDF, Word, Excel, ZIP u otros documentos de formato</p>
              </div>
            </div>
          </div>

          {/* Nuevos formatos seleccionados */}
          {selectedNewFormatFilesInfo.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">+ Nuevos Formatos por Subir ({selectedNewFormatFilesInfo.length})</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {selectedNewFormatFilesInfo.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 border border-emerald-500/30 rounded-lg bg-emerald-500/5 text-sm">
                    <div className="flex items-center gap-2.5 truncate">
                      <Paperclip className="h-4 w-4 text-emerald-600 shrink-0" />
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
                      onClick={() => handleRemoveNewFormatFile(idx)}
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

      {/* MODAL PARA AGREGAR / EDITAR PASO */}
      <PasoFormModal
        open={isPasoModalOpen}
        onOpenChange={setIsPasoModalOpen}
        initialData={editingPasoIndex !== null ? pasos[editingPasoIndex] : null}
        onSave={handleSavePaso}
      />

      {/* BOTONES */}
      <div className="flex justify-end gap-3 pb-8">
        <Button type="button" variant="outline" onClick={() => navigate("/inicio/procesos")} disabled={isUpdating || isUploadingMedia}>
          Cancelar
        </Button>
        <Button type="submit" className="gap-2" disabled={isUpdating || isUploadingMedia}>
          {isUpdating || isUploadingMedia ? <Loader2 className="h-4 w-4 animate-spin" /> : <SaveIcon className="h-4 w-4" />}
          Guardar cambios
        </Button>
      </div>
    </form>
  )
}
