import { useState } from "react"
import type React from "react"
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
} from "lucide-react"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { AreaCombobox } from "@/components/area-combobox"
import { UserCombobox } from "@/components/user-combobox"
import { TipoDocumentoCombobox } from "@/components/tipo-documento-combobox"
import { ProcesoCombobox } from "@/components/proceso-combobox"
import { DatePicker } from "@/components/ui/date-picker"
import { useCreateDocumentoMutation, useUploadMediaFileMutation } from "@/modules/documento/api/documentoApi"
import toast from "react-hot-toast"

export function CreateDocumentoForm({ className, ...props }: React.ComponentProps<"form">) {
  const navigate = useNavigate()
  const [createDocumento, { isLoading: isCreating }] = useCreateDocumentoMutation()
  const [uploadMediaFile, { isLoading: isUploading }] = useUploadMediaFileMutation()

  const isSubmitting = isCreating || isUploading

  // Wizard Step state (1, 2, 3)
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1)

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

  // Form State - Sección 2: Archivo y control documental
  const [versionInicial, setVersionInicial] = useState("01")
  const [fechaDocumento, setFechaDocumento] = useState(() => new Date().toISOString().split("T")[0])
  const [estado, setEstado] = useState("BORRADOR")
  const [observaciones, setObservaciones] = useState("")

  // Form State - Sección 3: Archivo
  const [realFile, setRealFile] = useState<File | null>(null)
  const [selectedFileInfo, setSelectedFileInfo] = useState<{
    nombre: string
    tamaño: string
  } | null>({
    nombre: "L-GPJSC-04-v01.pdf",
    tamaño: "1.24 MB",
  })

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2)
      setRealFile(file)
      setSelectedFileInfo({
        nombre: file.name,
        tamaño: `${sizeMb} MB`,
      })
      toast.success(`Archivo "${file.name}" seleccionado`)
    }
  }

  // Navegación paso a paso
  const handleNextStep1 = () => {
    if (!codigo.trim() || !nombre.trim()) {
      toast.error("Por favor ingresa el código y nombre del documento (*)")
      return
    }
    if (!areaId) {
      toast.error("Por favor selecciona un área (*)")
      return
    }
    if (!procesoId) {
      toast.error("Por favor selecciona un proceso (*)")
      return
    }
    setCurrentStep(2)
  }

  const handleNextStep2 = () => {
    if (!versionInicial.trim()) {
      toast.error("Por favor ingresa la versión inicial (*)")
      return
    }
    if (!fechaDocumento) {
      toast.error("Por favor selecciona la fecha del documento (*)")
      return
    }
    setCurrentStep(3)
  }

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as 1 | 2 | 3)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (currentStep !== 3) return

    if (!selectedFileInfo) {
      toast.error("Por favor adjunta un archivo para completar el registro (*)")
      return
    }

    let archivoUrl = ""
    let archivoNombre = selectedFileInfo.nombre
    let archivoTamaño = selectedFileInfo.tamaño

    try {
      // 1. Subir archivo real a media si existe
      if (realFile) {
        const formData = new FormData()
        formData.append("file", realFile)
        formData.append("path", "documentos")

        const uploadRes = await uploadMediaFile(formData).unwrap()
        archivoUrl = uploadRes.url
        archivoNombre = realFile.name
        const sizeMb = (realFile.size / (1024 * 1024)).toFixed(2)
        archivoTamaño = `${sizeMb} MB`
      }

      // 2. Guardar el documento
      await createDocumento({
        codigo: codigo.trim(),
        nombre: nombre.trim(),
        unidadGestion,
        tipoDocumentoId,
        areaId: areaId!,
        procesoId: procesoId!,
        responsableId,
        descripcion: descripcion.trim() || undefined,
        versionInicial,
        fechaDocumento,
        estado,
        archivoUrl: archivoUrl || undefined,
        archivoNombre,
        archivoTamaño,
        observaciones: observaciones.trim() || undefined,
        activo,
      }).unwrap()

      toast.success("Documento registrado exitosamente")
      navigate("/inicio/documentos")
    } catch (error: any) {
      console.error("Error al registrar documento:", error)
      const message = error?.data?.message || "Ocurrió un error al registrar el documento"
      toast.error(Array.isArray(message) ? message.join(", ") : message)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn("w-full mx-auto flex flex-col gap-6", className)} {...props}>

      {/* BARRA DE PASOS SUPERIOR */}
      <div className="w-full bg-card border rounded-lg p-5 shadow-xs">
        <div className="flex items-center justify-between max-w-3xl mx-auto relative">

          {/* Línea conectora de fondo */}
          <div className="absolute top-1/2 left-8 right-8 h-1 bg-muted -translate-y-1/2 -z-0" />

          {/* Línea conectora roja que se llena según el paso */}
          <div
            className="absolute top-1/2 left-8 h-1 bg-red-600 transition-all duration-500 -translate-y-1/2 -z-0"
            style={{
              width: currentStep === 1 ? "0%" : currentStep === 2 ? "50%" : "100%",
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
                currentStep > 2
                  ? "bg-red-600 text-white border-red-600"
                  : currentStep === 2
                    ? "bg-red-600 text-white border-red-600 ring-4 ring-red-100 dark:ring-red-950/40"
                    : "bg-background text-muted-foreground border-muted"
              )}
            >
              {currentStep > 2 ? <Check className="h-4 w-4" /> : "2"}
            </div>
            <span
              className={cn(
                "text-xs font-semibold tracking-tight transition-colors",
                currentStep >= 2 ? "text-red-600 dark:text-red-400 font-bold" : "text-muted-foreground"
              )}
            >
              2. Control documental
            </span>
          </button>

          {/* PASO 3 */}
          <button
            type="button"
            onClick={() => {
              if (codigo && nombre && areaId && procesoId && versionInicial) setCurrentStep(3)
            }}
            className="flex flex-col items-center gap-1.5 z-10 focus:outline-none group cursor-pointer"
          >
            <div
              className={cn(
                "h-9 w-9 rounded-full font-bold text-xs flex items-center justify-center transition-all duration-300 shadow-sm border-2",
                currentStep === 3
                  ? "bg-red-600 text-white border-red-600 ring-4 ring-red-100 dark:ring-red-950/40"
                  : "bg-background text-muted-foreground border-muted"
              )}
            >
              3
            </div>
            <span
              className={cn(
                "text-xs font-semibold tracking-tight transition-colors",
                currentStep === 3 ? "text-red-600 dark:text-red-400 font-bold" : "text-muted-foreground"
              )}
            >
              3. Subir archivo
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
                <span className="text-xs text-muted-foreground">Paso 1 de 3</span>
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

        {/* PASO 2: CONTROL DOCUMENTAL */}
        {currentStep === 2 && (
          <Card className="shadow-xs border bg-card w-full transition-all animate-in fade-in-50 duration-300">
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-red-600 text-white flex items-center justify-center text-xs font-bold">2</div>
                  <h3 className="text-base font-bold text-foreground tracking-tight">
                    Archivo y control documental
                  </h3>
                </div>
                <span className="text-xs text-muted-foreground">Paso 2 de 3</span>
              </div>

              <FieldGroup className="space-y-5">
                {/* Fila 1: Versión Inicial + Fecha + Estado */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Field>
                    <FieldLabel htmlFor="versionInicial" className="text-xs font-semibold uppercase">
                      Versión inicial <span className="text-destructive">*</span>
                    </FieldLabel>
                    <Input
                      id="versionInicial"
                      value={versionInicial}
                      onChange={(e) => setVersionInicial(e.target.value)}
                      placeholder="01"
                      required
                      disabled={isSubmitting}
                    />
                  </Field>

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

                  <Field>
                    <FieldLabel htmlFor="estado" className="text-xs font-semibold uppercase">
                      Estado <span className="text-destructive">*</span>
                    </FieldLabel>
                    <select
                      id="estado"
                      value={estado}
                      onChange={(e) => setEstado(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      disabled={isSubmitting}
                    >
                      <option value="BORRADOR">BORRADOR</option>
                      <option value="VIGENTE">VIGENTE</option>
                      <option value="EN REVISIÓN">EN REVISIÓN</option>
                      <option value="OBSOLETO">OBSOLETO</option>
                    </select>
                  </Field>
                </div>

                {/* Observaciones */}
                <Field>
                  <FieldLabel htmlFor="observaciones" className="text-xs font-semibold uppercase">
                    Observaciones / Detalle del cambio inicial <span className="text-muted-foreground font-normal">(opcional)</span>
                  </FieldLabel>
                  <Textarea
                    id="observaciones"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Describa cambios relevantes, contexto o notas adicionales sobre esta versión inicial."
                    className="min-h-[100px]"
                    disabled={isSubmitting}
                  />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        )}

        {/* PASO 3: SUBIR ARCHIVO */}
        {currentStep === 3 && (
          <Card className="shadow-xs border bg-card w-full transition-all animate-in fade-in-50 duration-300">
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-red-600 text-white flex items-center justify-center text-xs font-bold">3</div>
                  <h3 className="text-base font-bold text-foreground tracking-tight">
                    Subir archivo y confirmación
                  </h3>
                </div>
                <span className="text-xs text-muted-foreground">Paso 3 de 3</span>
              </div>

              <FieldGroup className="space-y-5">
                {/* Subir Archivo Dropzone */}
                <Field>
                  <FieldLabel className="text-xs font-semibold uppercase">
                    Subir archivo <span className="text-destructive">*</span>
                  </FieldLabel>
                  <div className="relative border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center text-center bg-muted/10 hover:bg-muted/20 transition-colors">
                    <input
                      type="file"
                      accept=".pdf,.docx,.xlsx"
                      onChange={handleFileChange}
                      disabled={isSubmitting}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full disabled:cursor-not-allowed"
                    />
                    <div className="p-3 bg-red-50 text-red-600 rounded-full mb-3">
                      <UploadCloud className="h-8 w-8" />
                    </div>
                    <p className="text-base font-semibold text-foreground">
                      Arrastre un archivo aquí o haga clic para seleccionar
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Formatos soportados: PDF, DOCX, XLSX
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

                {/* Archivo seleccionado box */}
                {selectedFileInfo && (
                  <div className="p-4 border rounded-lg bg-card space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase">
                      Archivo preparado para subir
                    </p>
                    <div className="flex items-center justify-between p-3 rounded-md bg-muted/30">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-red-600 text-white rounded font-bold text-xs uppercase">
                          FILE
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{selectedFileInfo.nombre}</p>
                          <p className="text-xs text-muted-foreground">{selectedFileInfo.tamaño}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => {
                            setRealFile(null)
                            setSelectedFileInfo(null)
                          }}
                          disabled={isSubmitting}
                          className="text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Resumen final */}
                <div className="p-4 rounded-lg bg-muted/20 border space-y-2 text-xs">
                  <p className="font-bold text-muted-foreground uppercase tracking-wider">Resumen de registro</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-foreground">
                    <div><span className="text-muted-foreground block text-[10px]">CÓDIGO</span> <strong>{codigo}</strong></div>
                    <div><span className="text-muted-foreground block text-[10px]">NOMBRE</span> <strong>{nombre}</strong></div>
                    <div><span className="text-muted-foreground block text-[10px]">VERSIÓN</span> <strong>v{versionInicial}</strong></div>
                    <div><span className="text-muted-foreground block text-[10px]">ESTADO</span> <strong>{estado}</strong></div>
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
              variant="outline"
              onClick={handlePrevStep}
              disabled={isSubmitting}
              className="gap-2"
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
              onClick={handleNextStep1}
              className="gap-2 bg-red-700 hover:bg-red-800 text-white"
            >
              Siguiente
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}

          {currentStep === 2 && (
            <Button
              type="button"
              onClick={handleNextStep2}
              className="gap-2 bg-red-700 hover:bg-red-800 text-white"
            >
              Siguiente
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}

          {currentStep === 3 && (
            <Button
              type="submit"
              disabled={isSubmitting}
              className="gap-2 bg-red-700 hover:bg-red-800 text-white"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Guardar documento
            </Button>
          )}
        </div>
      </div>
    </form>
  )
}
