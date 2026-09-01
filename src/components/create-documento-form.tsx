import { useState } from "react"
import type React from "react"
import { useDispatch } from "react-redux"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { useNavigate } from "react-router-dom"
import {
  FileText,
  UploadCloud,
  FileCode,
  FileSpreadsheet,
  CheckCircle2,
  Trash2,
  Save,
  Check,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Paperclip,
} from "lucide-react"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { AreaCombobox } from "@/components/area-combobox"
import { UserCombobox } from "@/components/user-combobox"
import { TipoDocumentoCombobox } from "@/components/tipo-documento-combobox"
import { ProcesoCombobox } from "@/components/proceso-combobox"
import { DatePicker } from "@/components/ui/date-picker"
import {
  documentoApi,
  useCreateDocumentoMutation,
  useUploadMultipleMediaFilesMutation,
} from "@/modules/documento/api/documentoApi"
import toast from "react-hot-toast"

// Función para obtener la fecha local actual en formato YYYY-MM-DD
const getTodayLocalString = () => {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function CreateDocumentoForm({ className, ...props }: React.ComponentProps<"form">) {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [createDocumento, { isLoading: isCreating }] = useCreateDocumentoMutation()
  const [uploadMultipleMediaFiles, { isLoading: isUploading }] = useUploadMultipleMediaFilesMutation()

  const [loadingStatusText, setLoadingStatusText] = useState<string>("")
  const [uploadProgress, setUploadProgress] = useState<number>(0)
  const isSubmitting = isCreating || isUploading || !!loadingStatusText

  // Wizard Step state (1 o 2)
  const [currentStep, setCurrentStep] = useState<1 | 2>(1)

  // Form State - Sección 1: Información del documento
  const [codigo, setCodigo] = useState("DOC-001")
  const [nombre, setNombre] = useState("")
  const [unidadGestion, setUnidadGestion] = useState("Segunda Sala Civil")
  const [tipoDocumentoId, setTipoDocumentoId] = useState<number | undefined>()
  const [areaId, setAreaId] = useState<number | undefined>()
  const [procesoId, setProcesoId] = useState<number | undefined>()
  const [responsableId, setResponsableId] = useState<number | undefined>()
  const [descripcion, setDescripcion] = useState("")
  const [activo, setActivo] = useState(true)

  // Form State - Sección 2: Fecha y Archivos
  const [fechaDocumento, setFechaDocumento] = useState(getTodayLocalString)
  const [realFiles, setRealFiles] = useState<File[]>([])
  const [selectedFilesInfo, setSelectedFilesInfo] = useState<
    Array<{ nombre: string; tamaño: string }>
  >([
    {
      nombre: "L-GPJSC-04-v01.pdf",
      tamaño: "1.2 MB",
    },
  ])

  // Helper para realizar la subida FormData reportando progreso en tiempo real
  const uploadWithProgress = (formData: FormData, onProgress: (percent: number, statusText: string) => void): Promise<any> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'
      const token = localStorage.getItem("token")

      xhr.open("POST", `${apiUrl}/documentos`)

      if (token) {
        xhr.setRequestHeader("Authorization", `Bearer ${token}`)
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 90)
          onProgress(percent, `Subiendo archivo(s)... ${percent}%`)
        }
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(100, "¡Procesamiento y guardado completado!")
          try {
            resolve(JSON.parse(xhr.responseText))
          } catch {
            resolve(xhr.responseText)
          }
        } else {
          try {
            reject(JSON.parse(xhr.responseText))
          } catch {
            reject({ message: "Error al registrar el documento" })
          }
        }
      }

      xhr.onerror = () => {
        reject({ message: "Error de red al conectar con el servidor" })
      }

      xhr.send(formData)
    })
  }

  // Manejar selección de archivos desde el input
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files)
      setRealFiles((prev) => [...prev, ...filesArray])

      const newFilesInfo = filesArray.map((f) => ({
        nombre: f.name,
        tamaño: `${(f.size / (1024 * 1024)).toFixed(2)} MB`,
      }))

      setSelectedFilesInfo((prev) => [...prev, ...newFilesInfo])
    }
  }

  // Eliminar un archivo seleccionado
  const handleRemoveFile = (index: number) => {
    setSelectedFilesInfo((prev) => prev.filter((_, i) => i !== index))
    setRealFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleNextStep = () => {
    if (!codigo.trim() || !nombre.trim() || !areaId || !procesoId) {
      toast.error("Por favor completa los campos obligatorios (*) para continuar.")
      return
    }
    setCurrentStep(2)
  }

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(1)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!codigo.trim() || !nombre.trim() || !areaId || !procesoId) {
      toast.error("Por favor completa los campos obligatorios (*)")
      setCurrentStep(1)
      return
    }

    if (selectedFilesInfo.length === 0) {
      toast.error("Por favor adjunta al menos un archivo para completar el registro (*)")
      return
    }

    try {
      setUploadProgress(0)
      setLoadingStatusText("Iniciando subida de archivo(s)... 0%")

      let fechaIsoConHora = fechaDocumento
      if (fechaDocumento) {
        const now = new Date()
        const hours = String(now.getHours()).padStart(2, "0")
        const minutes = String(now.getMinutes()).padStart(2, "0")
        const seconds = String(now.getSeconds()).padStart(2, "0")
        fechaIsoConHora = `${fechaDocumento}T${hours}:${minutes}:${seconds}`
      }

      const formData = new FormData()
      formData.append("codigo", codigo.trim())
      formData.append("nombre", nombre.trim())
      if (unidadGestion) formData.append("unidadGestion", unidadGestion)
      if (tipoDocumentoId) formData.append("tipoDocumentoId", String(tipoDocumentoId))
      formData.append("areaId", String(areaId))
      formData.append("procesoId", String(procesoId))
      if (responsableId) formData.append("responsableId", String(responsableId))
      if (descripcion.trim()) formData.append("descripcion", descripcion.trim())
      if (fechaIsoConHora) formData.append("fechaDocumento", fechaIsoConHora)
      formData.append("activo", String(activo))

      realFiles.forEach((file) => {
        formData.append("files", file)
      })

      await uploadWithProgress(formData, (percent, statusText) => {
        setUploadProgress(percent)
        setLoadingStatusText(statusText)
      })

      dispatch(documentoApi.util.invalidateTags([{ type: "Documento", id: "LIST" }]))

      setUploadProgress(100)
      toast.success("Documento y archivo(s) registrados exitosamente")
      navigate("/inicio/documentos")
    } catch (error: any) {
      console.error("Error al registrar documento:", error)
      const message = error?.message || error?.data?.message || "Ocurrió un error al registrar el documento"
      toast.error(Array.isArray(message) ? message.join(", ") : message)
    } finally {
      setLoadingStatusText("")
      setUploadProgress(0)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn("w-full mx-auto flex flex-col gap-6 relative", className)} {...props}>

      {/* OVERLAY DE CIRCULAR PROGRESS CARGANDO */}
      {isSubmitting && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs z-50 flex flex-col items-center justify-center gap-4 animate-in fade-in duration-200">
          <div className="relative flex items-center justify-center">
            {/* SVG Circular Progress Ring */}
            <svg className="w-24 h-24 transform -rotate-90">
              <circle
                cx="48"
                cy="48"
                r="38"
                stroke="currentColor"
                strokeWidth="6"
                className="text-muted/30"
                fill="transparent"
              />
              <circle
                cx="48"
                cy="48"
                r="38"
                stroke="currentColor"
                strokeWidth="6"
                className="text-red-600 transition-all duration-300 ease-out"
                strokeDasharray={2 * Math.PI * 38}
                strokeDashoffset={2 * Math.PI * 38 * (1 - uploadProgress / 100)}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-sm font-black text-foreground">{uploadProgress}%</span>
            </div>
          </div>
          <div className="text-center space-y-1">
            <p className="text-sm font-bold text-foreground flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-red-600" />
              {loadingStatusText || "Procesando..."}
            </p>
            <p className="text-xs text-muted-foreground">Por favor espere un momento</p>
          </div>
        </div>
      )}

      {/* BARRA DE PASOS SUPERIOR (2 PASOS) */}
      <div className="w-full bg-card border rounded-lg p-5 shadow-xs">
        <div className="flex items-center justify-between max-w-xl mx-auto relative">

          {/* Línea conectora de fondo */}
          <div className="absolute top-1/2 left-8 right-8 h-1 bg-muted -translate-y-1/2 -z-0" />

          {/* Línea conectora roja que se llena según el paso */}
          <div
            className="absolute top-1/2 left-8 h-1 bg-red-600 transition-all duration-500 -translate-y-1/2 -z-0"
            style={{
              width: currentStep === 1 ? "0%" : "100%",
            }}
          />

          {/* PASO 1 */}
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className="flex flex-col items-center gap-1.5 z-10 focus:outline-none group cursor-pointer"
          >
            <div
              className={cn(
                "h-9 w-9 rounded-full font-bold text-xs flex items-center justify-center transition-all duration-300 shadow-sm border-2",
                currentStep > 1
                  ? "bg-red-600 text-white border-red-600"
                  : currentStep === 1
                    ? "bg-red-600 text-white border-red-600 ring-4 ring-red-100 dark:ring-red-950/40"
                    : "bg-muted text-muted-foreground border-muted"
              )}
            >
              {currentStep > 1 ? <Check className="h-4 w-4" /> : "1"}
            </div>
            <span
              className={cn(
                "text-xs font-semibold tracking-tight transition-colors",
                currentStep >= 1 ? "text-red-600 dark:text-red-400 font-bold" : "text-muted-foreground"
              )}
            >
              1. Información del documento
            </span>
          </button>

          {/* PASO 2 */}
          <button
            type="button"
            onClick={() => {
              if (codigo && nombre && areaId && procesoId) setCurrentStep(2)
            }}
            className="flex flex-col items-center gap-1.5 z-10 focus:outline-none group cursor-pointer"
          >
            <div
              className={cn(
                "h-9 w-9 rounded-full font-bold text-xs flex items-center justify-center transition-all duration-300 shadow-sm border-2",
                currentStep === 2
                  ? "bg-red-600 text-white border-red-600 ring-4 ring-red-100 dark:ring-red-950/40"
                  : "bg-background text-muted-foreground border-muted"
              )}
            >
              2
            </div>
            <span
              className={cn(
                "text-xs font-semibold tracking-tight transition-colors",
                currentStep === 2 ? "text-red-600 dark:text-red-400 font-bold" : "text-muted-foreground"
              )}
            >
              2. Fecha y archivo
            </span>
          </button>

        </div>
      </div>

      {/* CONTENIDO DEL PASO ACTUAL A ANCHO COMPLETO */}
      <div className="w-full">
        {/* PASO 1: INFORMACIÓN DEL DOCUMENTO */}
        {currentStep === 1 && (
          <Card className="shadow-xs border bg-card w-full transition-all animate-in fade-in-50 duration-300">
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-red-600 text-white flex items-center justify-center text-xs font-bold">1</div>
                  <h3 className="text-base font-bold text-foreground tracking-tight">
                    Información del documento
                  </h3>
                </div>
                <span className="text-xs text-muted-foreground">Paso 1 de 2</span>
              </div>

              <FieldGroup className="space-y-5">
                {/* Fila 1: Código + Nombre */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel htmlFor="codigo" className="text-xs font-semibold uppercase">
                      Código del documento <span className="text-destructive">*</span>
                    </FieldLabel>
                    <Input
                      id="codigo"
                      value={codigo}
                      onChange={(e) => setCodigo(e.target.value)}
                      placeholder="DOC-001"
                      required
                      disabled={isSubmitting}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="nombre" className="text-xs font-semibold uppercase">
                      Nombre del documento <span className="text-destructive">*</span>
                    </FieldLabel>
                    <Input
                      id="nombre"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Ingrese el nombre del documento"
                      required
                      disabled={isSubmitting}
                    />
                  </Field>
                </div>

                {/* Fila 2: Unidad de gestión + Tipo de documento */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel htmlFor="unidadGestion" className="text-xs font-semibold uppercase">
                      Unidad de gestión <span className="text-destructive">*</span>
                    </FieldLabel>
                    <select
                      id="unidadGestion"
                      value={unidadGestion}
                      onChange={(e) => setUnidadGestion(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      disabled={isSubmitting}
                    >
                      <option value="Segunda Sala Civil">Segunda Sala Civil</option>
                      <option value="Corte Suprema">Corte Suprema</option>
                      <option value="Juzgado de Familia">Juzgado de Familia</option>
                    </select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="tipoDocumentoId" className="text-xs font-semibold uppercase">
                      Tipo de documento <span className="text-destructive">*</span>
                    </FieldLabel>
                    <TipoDocumentoCombobox
                      value={tipoDocumentoId}
                      onChange={(val) => setTipoDocumentoId(val)}
                      disabled={isSubmitting}
                    />
                  </Field>
                </div>

                {/* Fila 3: Área (Combobox) + Proceso (Combobox) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  <Field>
                    <FieldLabel htmlFor="areaId" className="text-xs font-semibold uppercase">
                      Área <span className="text-destructive">*</span>
                    </FieldLabel>
                    <AreaCombobox
                      value={areaId}
                      onChange={(val) => {
                        setAreaId(val)
                        setProcesoId(undefined)
                      }}
                      disabled={isSubmitting}
                    />
                    {areaId ? (
                      <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1 mt-1">
                        <Check className="h-3 w-3" /> Área seleccionada correctamente.
                      </p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Selecciona el área perteneciente.
                      </p>
                    )}
                  </Field>

                  <Field className="relative">
                    <FieldLabel htmlFor="procesoId" className="text-xs font-semibold uppercase">
                      Proceso <span className="text-destructive">*</span>
                    </FieldLabel>
                    <ProcesoCombobox
                      value={procesoId}
                      onChange={(val) => setProcesoId(val)}
                      areaId={areaId}
                      onlyPrincipal={true}
                      disabled={isSubmitting}
                    />
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Procesos principales disponibles para el área seleccionada
                    </p>
                  </Field>
                </div>

                {/* Fila 4: Responsable (UserCombobox) */}
                <Field>
                  <FieldLabel htmlFor="responsableId" className="text-xs font-semibold uppercase">
                    Responsable <span className="text-destructive">*</span>
                  </FieldLabel>
                  <UserCombobox value={responsableId} onChange={setResponsableId} disabled={isSubmitting} />
                </Field>

                {/* Fila 5: Descripción */}
                <Field>
                  <FieldLabel htmlFor="descripcion" className="text-xs font-semibold uppercase">
                    Descripción
                  </FieldLabel>
                  <Textarea
                    id="descripcion"
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    placeholder="Describa el propósito, alcance y contenido del documento."
                    className="min-h-[80px]"
                    disabled={isSubmitting}
                  />
                </Field>

                {/* Toggle Activo */}
                <div className="flex items-center space-x-2 pt-1">
                  <Checkbox
                    id="activo"
                    checked={activo}
                    onCheckedChange={(checked) => setActivo(checked as boolean)}
                    disabled={isSubmitting}
                  />
                  <div className="grid gap-0.5 leading-none">
                    <label
                      htmlFor="activo"
                      className="text-xs font-bold uppercase cursor-pointer"
                    >
                      Documento activo
                    </label>
                    <p className="text-[11px] text-muted-foreground">
                      El documento estará disponible para su consulta.
                    </p>
                  </div>
                </div>
              </FieldGroup>
            </CardContent>
          </Card>
        )}

        {/* PASO 2: FECHA Y ARCHIVOS */}
        {currentStep === 2 && (
          <Card className="shadow-xs border bg-card w-full transition-all animate-in fade-in-50 duration-300">
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-red-600 text-white flex items-center justify-center text-xs font-bold">2</div>
                  <h3 className="text-base font-bold text-foreground tracking-tight">
                    Fecha y archivo adjunto
                  </h3>
                </div>
                <span className="text-xs text-muted-foreground">Paso 2 de 2</span>
              </div>

              <FieldGroup className="space-y-5">
                {/* Fila 1: Fecha del documento */}
                <Field>
                  <FieldLabel htmlFor="fechaDocumento" className="text-xs font-semibold uppercase">
                    Fecha del documento <span className="text-destructive">*</span>
                  </FieldLabel>
                  <DatePicker
                    value={fechaDocumento}
                    onChange={(dateStr) => setFechaDocumento(dateStr)}
                    placeholder="Seleccionar fecha..."
                    disabled={isSubmitting}
                  />
                </Field>

                {/* Subir Archivo(s) Dropzone */}
                <Field>
                  <FieldLabel className="text-xs font-semibold uppercase flex items-center justify-between">
                    <span>Subir archivo(s) <span className="text-destructive">*</span></span>
                    <span className="text-[11px] text-muted-foreground font-normal">
                      Puedes seleccionar uno o varios archivos
                    </span>
                  </FieldLabel>
                  <div className="relative border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center text-center bg-muted/10 hover:bg-muted/20 transition-colors">
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.docx,.xlsx"
                      onChange={handleFileChange}
                      disabled={isSubmitting}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full disabled:cursor-not-allowed"
                    />
                    <div className="p-3 bg-red-50 text-red-600 rounded-full mb-3">
                      <UploadCloud className="h-8 w-8" />
                    </div>
                    <p className="text-base font-semibold text-foreground">
                      Arrastre sus archivos aquí o haga clic para seleccionar
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Se enviarán primero a Media y se guardarán en <code className="font-mono text-red-600">/media/documentos</code>
                    </p>
                    <div className="flex items-center gap-3 mt-4 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-semibold text-red-600 bg-red-50 px-2 py-1 rounded">
                        <FileText className="h-4 w-4" /> PDF
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                        <FileCode className="h-4 w-4" /> DOCX
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">
                        <FileSpreadsheet className="h-4 w-4" /> XLSX
                      </span>
                    </div>
                  </div>
                </Field>

                {/* Lista de archivos seleccionados */}
                {selectedFilesInfo.length > 0 && (
                  <div className="p-4 border rounded-lg bg-card space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1.5">
                        <Paperclip className="h-3.5 w-3.5" />
                        Archivos preparados ({selectedFilesInfo.length})
                      </p>
                    </div>

                    <div className="space-y-2">
                      {selectedFilesInfo.map((info, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-3 rounded-md bg-muted/30 border"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-red-600 text-white rounded font-bold text-xs uppercase">
                              FILE
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-foreground">{info.nombre}</p>
                              <p className="text-xs text-muted-foreground">{info.tamaño}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => handleRemoveFile(idx)}
                              disabled={isSubmitting}
                              className="text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Resumen final */}
                <div className="p-4 rounded-lg bg-muted/20 border space-y-2 text-xs">
                  <p className="font-bold text-muted-foreground uppercase tracking-wider">Resumen del documento</p>
                  <div className="grid grid-cols-2 gap-3 text-foreground">
                    <div><span className="text-muted-foreground block text-[10px]">CÓDIGO</span> <strong>{codigo}</strong></div>
                    <div><span className="text-muted-foreground block text-[10px]">NOMBRE</span> <strong>{nombre}</strong></div>
                  </div>
                </div>
              </FieldGroup>
            </CardContent>
          </Card>
        )}
      </div>

      {/* BOTONES NAVEGACIÓN PASO A PASO */}
      <div className="flex items-center justify-between pt-4 border-t pb-8 w-full">
        <div>
          {currentStep > 1 && (
            <Button
              type="button"
              onClick={handlePrevStep}
              disabled={isSubmitting}
              className="gap-2 border text-foreground hover:bg-muted font-semibold px-4"
            >
              <ArrowLeft className="h-4 w-4" />
              Anterior
            </Button>
          )}
        </div>

        <div className="flex gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate("/inicio/documentos")}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>

          {currentStep === 1 && (
            <Button
              type="button"
              onClick={handleNextStep}
              className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold px-5"
            >
              Siguiente
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}

          {currentStep === 2 && (
            <Button
              type="submit"
              disabled={isSubmitting}
              className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold px-5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Procesando...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Guardar documento</span>
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </form>
  )
}
