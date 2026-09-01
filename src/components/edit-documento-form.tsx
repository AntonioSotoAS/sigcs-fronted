import { useState, useEffect } from "react"
import type React from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { useNavigate } from "react-router-dom"
import {
  FileText,
  UploadCloud,
  FileCode,
  FileSpreadsheet,
  Trash2,
  Save,
  Loader2,
  Paperclip,
  Eye,
  Download,
  Building2,
  Layers,
  GitBranch,
  UserCheck
} from "lucide-react"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { AreaCombobox } from "@/components/area-combobox"
import { UserCombobox } from "@/components/user-combobox"
import { TipoDocumentoCombobox } from "@/components/tipo-documento-combobox"
import { UnidadGestionCombobox } from "@/components/unidad-gestion-combobox"
import { ProcesoCombobox } from "@/components/proceso-combobox"
import { DatePicker } from "@/components/ui/date-picker"
import {
  useGetDocumentoQuery,
  useUpdateDocumentoMutation,
  useUploadMultipleMediaFilesMutation,
} from "@/modules/documento/api/documentoApi"
import toast from "react-hot-toast"

interface EditDocumentoFormProps extends React.ComponentProps<"form"> {
  documentoId: number
}

export function EditDocumentoForm({ documentoId, className, ...props }: EditDocumentoFormProps) {
  const navigate = useNavigate()
  const { data: documento, isLoading: isFetching, isError } = useGetDocumentoQuery(documentoId)
  const [updateDocumento, { isLoading: isUpdating }] = useUpdateDocumentoMutation()
  const [uploadMultipleMediaFiles, { isLoading: isUploading }] = useUploadMultipleMediaFilesMutation()

  // Form State
  const [codigo, setCodigo] = useState("")
  const [nombre, setNombre] = useState("")
  const [unidadGestion, setUnidadGestion] = useState("")
  const [tipoDocumentoId, setTipoDocumentoId] = useState<number | undefined>()
  const [areaId, setAreaId] = useState<number | undefined>()
  const [procesoId, setProcesoId] = useState<number | undefined>()
  const [responsableId, setResponsableId] = useState<number | undefined>()
  const [descripcion, setDescripcion] = useState("")
  const [activo, setActivo] = useState(true)
  const [fechaDocumento, setFechaDocumento] = useState("")

  // Archivos existentes y nuevos
  const [existingFiles, setExistingFiles] = useState<string[]>([])
  const [newFiles, setNewFiles] = useState<File[]>([])
  const [selectedNewFilesInfo, setSelectedNewFilesInfo] = useState<
    Array<{ nombre: string; tamaño: string }>
  >([])

  useEffect(() => {
    if (documento) {
      setCodigo(documento.codigo || "")
      setNombre(documento.nombre || "")
      setUnidadGestion(documento.unidadGestion || "")
      setTipoDocumentoId(documento.tipoDocumento?.id)
      setAreaId(documento.area?.id)
      setProcesoId(documento.proceso?.id)
      setResponsableId(documento.responsable?.id)
      setDescripcion(documento.descripcion || "")
      setActivo(documento.activo ?? true)

      if (documento.fechaDocumento) {
        const d = new Date(documento.fechaDocumento)
        if (!isNaN(d.getTime())) {
          const year = d.getFullYear()
          const month = String(d.getMonth() + 1).padStart(2, '0')
          const day = String(d.getDate()).padStart(2, '0')
          setFechaDocumento(`${year}-${month}-${day}`)
        }
      }

      // Inicializar lista de archivos existentes
      const filesList = documento.pathArchivos && documento.pathArchivos.length > 0
        ? documento.pathArchivos
        : (documento.archivoUrl ? [documento.archivoUrl] : [])

      setExistingFiles(filesList)
    }
  }, [documento])

  const getFullFileUrl = (rawUrl: string) => {
    if (!rawUrl) return ""
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) return rawUrl
    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3007/api').replace(/\/+$/, '')
    const cleanPath = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`
    return `${baseUrl}${cleanPath}`
  }

  const handleViewFileUrl = (url: string) => {
    if (!url) return
    const fullUrl = getFullFileUrl(url)
    window.open(fullUrl, "_blank", "noopener,noreferrer")
  }

  const handleDownloadFileUrl = async (url: string) => {
    if (!url) return
    const fullUrl = getFullFileUrl(url)
    const fileName = url.split("/").pop() || "archivo-descargado"

    try {
      toast.loading("Iniciando descarga...", { id: "downloading-toast" })
      const response = await fetch(fullUrl)
      if (!response.ok) throw new Error("No se pudo obtener el archivo del servidor")

      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = blobUrl
      a.download = fileName
      document.body.appendChild(a)
      a.click()

      window.URL.revokeObjectURL(blobUrl)
      document.body.removeChild(a)
      toast.success("Descarga completada con éxito", { id: "downloading-toast" })
    } catch (error) {
      console.error("Error descargando archivo:", error)
      toast.error("Error al descargar el archivo", { id: "downloading-toast" })
      window.open(fullUrl, "_blank")
    }
  }

  const handleRemoveExistingFile = (index: number) => {
    setExistingFiles((prev) => prev.filter((_, i) => i !== index))
    toast.success("Archivo removido de la lista. Guarda los cambios para confirmar.")
  }

  const handleNewFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files)
      setNewFiles((prev) => [...prev, ...filesArray])

      const newInfos = filesArray.map((f) => ({
        nombre: f.name,
        tamaño: `${(f.size / (1024 * 1024)).toFixed(2)} MB`,
      }))

      setSelectedNewFilesInfo((prev) => [...prev, ...newInfos])
      toast.success(`${filesArray.length} nuevo(s) archivo(s) seleccionado(s)`)
    }
  }

  const handleRemoveNewFile = (index: number) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== index))
    setSelectedNewFilesInfo((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!codigo.trim() || !nombre.trim() || !areaId || !procesoId) {
      toast.error("Por favor completa todos los campos requeridos (*)")
      return
    }

    if (existingFiles.length === 0 && newFiles.length === 0) {
      toast.error("El documento debe conservar o tener al menos un archivo adjunto (*)")
      return
    }

    try {
      let newlyUploadedUrls: string[] = []
      if (newFiles.length > 0) {
        toast.loading(`Subiendo ${newFiles.length} nuevo(s) archivo(s)...`, { id: "updating-doc" })
        const formData = new FormData()
        newFiles.forEach((file) => {
          formData.append("files", file)
        })
        formData.append("path", `documentos/${documentoId}`)

        const mediaRes = await uploadMultipleMediaFiles(formData).unwrap()
        newlyUploadedUrls = mediaRes.urls || mediaRes.files?.map((f) => f.url) || []
      }

      const finalPathArchivos = [...existingFiles, ...newlyUploadedUrls]

      let fechaIsoConHora = fechaDocumento
      if (fechaDocumento) {
        const now = new Date()
        const hours = String(now.getHours()).padStart(2, "0")
        const minutes = String(now.getMinutes()).padStart(2, "0")
        const seconds = String(now.getSeconds()).padStart(2, "0")
        fechaIsoConHora = `${fechaDocumento}T${hours}:${minutes}:${seconds}`
      }

      await updateDocumento({
        id: documentoId,
        data: {
          codigo: codigo.trim(),
          nombre: nombre.trim(),
          unidadGestion,
          tipoDocumentoId,
          areaId: areaId!,
          procesoId: procesoId!,
          responsableId,
          descripcion: descripcion.trim() || undefined,
          fechaDocumento: fechaIsoConHora,
          archivoUrl: finalPathArchivos[0] || undefined,
          pathArchivos: finalPathArchivos,
          activo,
        },
      }).unwrap()

      toast.success("Documento actualizado exitosamente", { id: "updating-doc" })
      navigate("/inicio/documentos")
    } catch (error: any) {
      console.error("Error al actualizar documento:", error)
      const message = error?.data?.message || "Ocurrió un error al actualizar el documento"
      toast.error(Array.isArray(message) ? message.join(", ") : message, { id: "updating-doc" })
    }
  }

  if (isFetching) {
    return (
      <Card className="w-full max-w-5xl mx-auto flex justify-center items-center h-64 border rounded-md">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </Card>
    )
  }

  if (isError || !documento) {
    return (
      <Card className="w-full max-w-5xl mx-auto flex flex-col justify-center items-center h-64 gap-4 border rounded-md">
        <p className="text-destructive font-medium">Error al cargar la información del documento.</p>
        <Button variant="outline" onClick={() => navigate("/inicio/documentos")}>
          Volver a la lista
        </Button>
      </Card>
    )
  }

  return (
    <form onSubmit={handleSubmit} className={cn("w-full max-w-5xl mx-auto flex flex-col gap-6", className)} {...props}>

      {/* SECCIÓN 1: DATOS DEL DOCUMENTO */}
      <Card>
        <CardHeader className="pb-4 border-b">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">1</div>
            <CardTitle className="text-base font-bold">Información General del Documento</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <FieldGroup>
            {/* Fila 1: Código + Nombre */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field>
                <FieldLabel htmlFor="codigo">Código del documento <span className="text-destructive">*</span></FieldLabel>
                <Input
                  id="codigo"
                  name="codigo"
                  placeholder="DOC-001"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  required
                />
              </Field>
              <Field className="md:col-span-2">
                <FieldLabel htmlFor="nombre">Nombre del documento <span className="text-destructive">*</span></FieldLabel>
                <Input
                  id="nombre"
                  name="nombre"
                  placeholder="Ingrese el nombre normativo del documento"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                />
              </Field>
            </div>

            {/* Fila 2: Área + Proceso */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <Field>
                <FieldLabel htmlFor="areaId">Área perteneciente <span className="text-destructive">*</span></FieldLabel>
                <AreaCombobox
                  value={areaId}
                  onChange={(val) => {
                    setAreaId(val)
                    setProcesoId(undefined)
                  }}
                  disabled={isUpdating || isUploading}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="procesoId">Proceso asociado <span className="text-destructive">*</span></FieldLabel>
                <ProcesoCombobox
                  value={procesoId}
                  onChange={setProcesoId}
                  areaId={areaId}
                  onlyPrincipal={true}
                  disabled={!areaId || isUpdating || isUploading}
                />
                {!areaId && (
                  <p className="text-[11px] text-amber-600 font-medium mt-1">
                    ⚠️ Selecciona un área primero para habilitar sus procesos.
                  </p>
                )}
              </Field>
            </div>

            {/* Fila 3: Tipo Documento + Unidad de Gestión */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="tipoDocumentoId">Tipo de documento</FieldLabel>
                <TipoDocumentoCombobox value={tipoDocumentoId} onChange={setTipoDocumentoId} disabled={isUpdating || isUploading} />
              </Field>
              <Field>
                <FieldLabel htmlFor="unidadGestion">Unidad de Gestión de Calidad</FieldLabel>
                <UnidadGestionCombobox
                  value={unidadGestion}
                  onChange={(val) => setUnidadGestion(val)}
                  disabled={isUpdating || isUploading}
                />
              </Field>
            </div>

            {/* Fila 4: Responsable + Fecha */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="responsableId">Responsable asignado</FieldLabel>
                <UserCombobox value={responsableId} onChange={setResponsableId} disabled={isUpdating || isUploading} />
              </Field>
              <Field>
                <FieldLabel htmlFor="fechaDocumento">Fecha del documento</FieldLabel>
                <DatePicker value={fechaDocumento} onChange={setFechaDocumento} disabled={isUpdating || isUploading} />
              </Field>
            </div>

            {/* Fila 5: Descripción */}
            <Field>
              <FieldLabel htmlFor="descripcion">Descripción / Resumen</FieldLabel>
              <Textarea
                id="descripcion"
                name="descripcion"
                placeholder="Breve descripción o resumen del documento normativo"
                className="min-h-[90px]"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
              />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      {/* SECCIÓN 2: ARCHIVOS ADJUNTOS */}
      <Card>
        <CardHeader className="pb-4 border-b">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">2</div>
            <CardTitle className="text-base font-bold">Archivos Adjuntos (Ver, Reemplazar o Agregar)</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-5">
          {/* Archivos Guardados Actualmente */}
          {existingFiles.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Archivos Actualmente Registrados ({existingFiles.length})
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {existingFiles.map((url, idx) => {
                  const filename = url.split("/").pop() || `Archivo ${idx + 1}`
                  return (
                    <div key={idx} className="flex items-center justify-between p-3.5 border rounded-lg bg-card shadow-2xs hover:bg-muted/30 transition-colors">
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        <Paperclip className="h-4 w-4 text-primary shrink-0" />
                        <span className="font-medium text-sm text-foreground truncate">{filename}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                          onClick={() => handleViewFileUrl(url)}
                          title="Ver archivo"
                        >
                          <Eye className="h-4 w-4 text-primary" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                          onClick={() => handleDownloadFileUrl(url)}
                          title="Descargar archivo"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10 shrink-0"
                          onClick={() => handleRemoveExistingFile(idx)}
                          title="Remover archivo"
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

          {/* Zona de subida de nuevos o reemplazos */}
          <div className="border-2 border-dashed rounded-lg p-6 text-center hover:bg-muted/50 transition-colors cursor-pointer relative">
            <input
              type="file"
              multiple
              onChange={handleNewFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex flex-col items-center gap-2">
              <div className="p-3 bg-muted rounded-full">
                <UploadCloud className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium">Haz clic o arrastra nuevos archivos para adjuntar o reemplazar</p>
                <p className="text-xs text-muted-foreground mt-1">Soporta PDF, Word, Excel, ZIP u otros documentos normativos</p>
              </div>
            </div>
          </div>

          {/* Nuevos archivos por subir */}
          {selectedNewFilesInfo.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">+ Nuevos Archivos por Agregar ({selectedNewFilesInfo.length})</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedNewFilesInfo.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3.5 border border-emerald-500/30 rounded-lg bg-emerald-500/5 text-sm">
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
                      onClick={() => handleRemoveNewFile(idx)}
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

      {/* BOTONES */}
      <div className="flex justify-end gap-3 pb-8">
        <Button type="button" variant="outline" onClick={() => navigate("/inicio/documentos")} disabled={isUpdating || isUploading}>
          Cancelar
        </Button>
        <Button type="submit" className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold" disabled={isUpdating || isUploading}>
          {isUpdating || isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Guardar Cambios
        </Button>
      </div>
    </form>
  )
}
