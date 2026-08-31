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
  ArrowRight,
  Check,
  CalendarIcon
} from "lucide-react"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { AreaCombobox } from "@/components/area-combobox"
import { UserCombobox } from "@/components/user-combobox"
import { TipoDocumentoCombobox } from "@/components/tipo-documento-combobox"
import { useGetProcesosQuery } from "@/modules/proceso/api/procesoApi"
import toast from "react-hot-toast"

export function CreateDocumentoForm({ className, ...props }: React.ComponentProps<"form">) {
  const navigate = useNavigate()
  const { data: procesos = [], isLoading: isLoadingProcesos } = useGetProcesosQuery()

  // Form State - Sección 1
  const [codigo, setCodigo] = useState("DOC-001")
  const [nombre, setNombre] = useState("")
  const [unidadGestion, setUnidadGestion] = useState("Segunda Sala Civil")
  const [tipoDocumentoId, setTipoDocumentoId] = useState<number | string>("")
  const [areaId, setAreaId] = useState<number | undefined>()
  const [procesoId, setProcesoId] = useState<number | "">("")
  const [responsableId, setResponsableId] = useState<number | undefined>()
  const [descripcion, setDescripcion] = useState("")
  const [activo, setActivo] = useState(true)

  // Form State - Sección 2
  const [versionInicial, setVersionInicial] = useState("01")
  const [fechaDocumento, setFechaDocumento] = useState("2025-05-21")
  const [estado, setEstado] = useState("BORRADOR")
  const [observaciones, setObservaciones] = useState("")

  // Mock File Upload State
  const [selectedFile, setSelectedFile] = useState<{
    nombre: string
    tamaño: string
  } | null>({
    nombre: "L-GPJSC-04-v01.pdf",
    tamaño: "1.24 MB",
  })

  // Filtrar procesos disponibles (solo los principales esPrincipal === true) según el área seleccionada
  const procesosDisponibles = areaId
    ? procesos.filter((p) => p.area?.id === areaId && p.esPrincipal)
    : procesos.filter((p) => p.esPrincipal)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2)
      setSelectedFile({
        nombre: file.name,
        tamaño: `${sizeMb} MB`,
      })
      toast.success(`Archivo "${file.name}" seleccionado`)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!codigo.trim() || !nombre.trim()) {
      toast.error("Por favor completa el código y nombre del documento (*)")
      return
    }

    if (!selectedFile) {
      toast.error("Por favor adjunta un archivo para la versión inicial (*)")
      return
    }

    toast.success("Documento registrado exitosamente")
    navigate("/inicio/documentos")
  }

  return (
    <form onSubmit={handleSubmit} className={cn("w-full mx-auto flex flex-col gap-6", className)} {...props}>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">

        {/* COLUMNA IZQUIERDA: FORMULARIO PRINCIPAL (3 COLS) */}
        <div className="lg:col-span-3 flex flex-col gap-6">

          {/* 1. INFORMACIÓN DEL DOCUMENTO */}
          <Card className="shadow-xs border bg-card">
            <CardContent className="p-6 space-y-6">
              <h3 className="text-base font-bold text-foreground tracking-tight border-b pb-3">
                1. Información del documento
              </h3>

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
                    />
                  </Field>
                </div>

                {/* Fila 3: Área (Combobox) + Determina Arrow + Proceso */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  <Field>
                    <FieldLabel htmlFor="areaId" className="text-xs font-semibold uppercase">
                      Área <span className="text-destructive">*</span>
                    </FieldLabel>
                    <AreaCombobox value={areaId} onChange={setAreaId} />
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
                    <select
                      id="procesoId"
                      value={procesoId}
                      onChange={(e) => setProcesoId(e.target.value ? Number(e.target.value) : "")}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      disabled={isLoadingProcesos || procesosDisponibles.length === 0}
                    >
                      {procesosDisponibles.length === 0 ? (
                        <option value="">No hay procesos disponibles para este área</option>
                      ) : (
                        <>
                          <option value="">Seleccione un proceso</option>
                          {procesosDisponibles.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nombre} ({p.codigo} - v{p.version})
                            </option>
                          ))}
                        </>
                      )}
                    </select>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Procesos disponibles para el área seleccionada
                    </p>
                  </Field>
                </div>

                {/* Fila 4: Responsable (UserCombobox) */}
                <Field>
                  <FieldLabel htmlFor="responsableId" className="text-xs font-semibold uppercase">
                    Responsable <span className="text-destructive">*</span>
                  </FieldLabel>
                  <UserCombobox value={responsableId} onChange={setResponsableId} />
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
                  />
                </Field>

                {/* Toggle Activo */}
                <div className="flex items-center space-x-2 pt-1">
                  <Checkbox
                    id="activo"
                    checked={activo}
                    onCheckedChange={(checked) => setActivo(checked as boolean)}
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

          {/* 2. ARCHIVO Y CONTROL DOCUMENTAL */}
          <Card className="shadow-xs border bg-card">
            <CardContent className="p-6 space-y-6">
              <h3 className="text-base font-bold text-foreground tracking-tight border-b pb-3">
                2. Archivo y control documental
              </h3>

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
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="fechaDocumento" className="text-xs font-semibold uppercase">
                      Fecha del documento <span className="text-destructive">*</span>
                    </FieldLabel>
                    <div className="relative">
                      <Input
                        id="fechaDocumento"
                        type="date"
                        value={fechaDocumento}
                        onChange={(e) => setFechaDocumento(e.target.value)}
                        required
                      />
                      <CalendarIcon className="h-4 w-4 absolute right-3 top-2.5 text-muted-foreground pointer-events-none" />
                    </div>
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
                    >
                      <option value="BORRADOR">BORRADOR</option>
                      <option value="VIGENTE">VIGENTE</option>
                      <option value="EN REVISIÓN">EN REVISIÓN</option>
                      <option value="OBSOLETO">OBSOLETO</option>
                    </select>
                  </Field>
                </div>

                {/* Subir Archivo Dropzone */}
                <Field>
                  <FieldLabel className="text-xs font-semibold uppercase">
                    Subir archivo <span className="text-destructive">*</span>
                  </FieldLabel>
                  <div className="relative border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center text-center bg-muted/10 hover:bg-muted/20 transition-colors">
                    <input
                      type="file"
                      accept=".pdf,.docx,.xlsx"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <div className="p-3 bg-red-50 text-red-600 rounded-full mb-2">
                      <UploadCloud className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-medium text-foreground">
                      Arrastre un archivo aquí o haga clic para seleccionar
                    </p>
                    <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
                      <span>Formatos aceptados:</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-red-600 bg-red-50 px-1.5 py-0.5 rounded">
                        <FileText className="h-3.5 w-3.5" /> PDF
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                        <FileCode className="h-3.5 w-3.5" /> DOCX
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                        <FileSpreadsheet className="h-3.5 w-3.5" /> XLSX
                      </span>
                    </div>
                  </div>
                </Field>

                {/* Archivo seleccionado box */}
                {selectedFile && (
                  <div className="p-3 border rounded-lg bg-card space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase">
                      Archivo seleccionado
                    </p>
                    <div className="flex items-center justify-between p-2 rounded-md bg-muted/20">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-red-600 text-white rounded font-bold text-xs uppercase">
                          PDF
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{selectedFile.nombre}</p>
                          <p className="text-xs text-muted-foreground">{selectedFile.tamaño}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => setSelectedFile(null)}
                          className="text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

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
                    className="min-h-[80px]"
                  />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        </div>

        {/* COLUMNA DERECHA: SIDECARD FLUJO DE RELACIÓN (1 COL) */}
        <div className="lg:col-span-1">
          <Card className="border shadow-xs bg-card sticky top-6">
            <CardContent className="p-5 space-y-6">
              <h4 className="text-sm font-bold text-red-600 dark:text-red-400 uppercase tracking-wider">
                Flujo de relación
              </h4>

              <div className="space-y-6 relative before:absolute before:left-3 before:top-4 before:bottom-4 before:w-0.5 before:bg-muted">
                {/* Paso 1 */}
                <div className="flex items-start gap-3 relative z-10">
                  <div className="h-6.5 w-6.5 rounded-full bg-red-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
                    1
                  </div>
                  <div>
                    <p className="text-xs font-bold text-foreground">Seleccione el área</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-normal">
                      El área define el contexto del documento.
                    </p>
                  </div>
                </div>

                {/* Paso 2 */}
                <div className="flex items-start gap-3 relative z-10">
                  <div className="h-6.5 w-6.5 rounded-full bg-muted text-muted-foreground font-bold text-xs flex items-center justify-center shrink-0 border">
                    2
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">Elija el proceso</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-normal">
                      Los procesos se filtran según el área seleccionada.
                    </p>
                  </div>
                </div>

                {/* Paso 3 */}
                <div className="flex items-start gap-3 relative z-10">
                  <div className="h-6.5 w-6.5 rounded-full bg-muted text-muted-foreground font-bold text-xs flex items-center justify-center shrink-0 border">
                    3
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">Suba el documento</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-normal">
                      Complete la información y adjunte el archivo correspondiente.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* BOTONES INFERIORES */}
      <div className="flex justify-end gap-3 pt-4 border-t pb-8">
        <Button type="button" variant="outline" onClick={() => navigate("/inicio/documentos")}>
          Cancelar
        </Button>
        <Button type="submit" className="gap-2 bg-red-700 hover:bg-red-800 text-white">
          <Save className="h-4 w-4" />
          Guardar documento
        </Button>
      </div>
    </form>
  )
}
