import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, Trash2, Calendar, Plus, Target, Settings, Users, FileText, Upload, EyeIcon, Sparkles } from "lucide-react"
import toast from "react-hot-toast"
import {
  useGetUnidadGestionQuery,
  useUpdateUnidadGestionMutation,
  useListarAreasAsignadasQuery,
  useRemoverAreaMutation
} from "@/modules/unidad-gestion/api/unidadGestionApi"
import { useUploadMediaMutation } from "@/modules/media/api/mediaApi"
import { TipoGestion, type AlcanceDetalle } from "@/modules/unidad-gestion/types"
import { AsignarAreaModal } from "./asignar-area-modal"

interface EditUnidadGestionFormProps extends React.ComponentProps<"div"> {
  unidadGestionId: number;
}

export function EditUnidadGestionForm({
  unidadGestionId,
  className,
  ...props
}: EditUnidadGestionFormProps) {
  const navigate = useNavigate();
  const { data: unidad, isLoading: isFetching, isError } = useGetUnidadGestionQuery(unidadGestionId);
  const { data: areas = [] } = useListarAreasAsignadasQuery(unidadGestionId);

  const [updateUnidadGestion, { isLoading: isUpdating }] = useUpdateUnidadGestionMutation();
  const [uploadMedia, { isLoading: isUploading }] = useUploadMediaMutation();
  const [removerArea] = useRemoverAreaMutation();

  const [activo, setActivo] = useState(true);
  const [anioISO, setAnioISO] = useState<number>(new Date().getFullYear());
  const [pathManual, setPathManual] = useState<string>("");
  const [manualFile, setManualFile] = useState<File | null>(null);
  const [alcances, setAlcances] = useState<AlcanceDetalle[]>([]);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTipo, setSelectedTipo] = useState<TipoGestion>(TipoGestion.OPERATIVO);

  useEffect(() => {
    if (unidad) {
      setActivo(unidad.activo);
      setAnioISO(unidad.anioISO ?? new Date().getFullYear());
      setPathManual(unidad.pathManual || "");
      setAlcances(unidad.alcances || []);
    }
  }, [unidad]);

  const addAlcance = () => {
    setAlcances(prev => [...prev, { servicio: "", descripcion: "" }]);
  };

  const removeAlcanceItem = (index: number) => {
    setAlcances(prev => prev.filter((_, i) => i !== index));
  };

  const updateAlcanceItem = (index: number, field: keyof AlcanceDetalle, value: string) => {
    setAlcances(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const getFullFileUrl = (rawUrl: string) => {
    if (!rawUrl) return ""
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) return rawUrl
    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3007/api').replace(/\/+$/, '')
    const cleanPath = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`
    return `${baseUrl}${cleanPath}`
  }

  const handleViewManual = () => {
    if (!pathManual) return
    window.open(getFullFileUrl(pathManual), "_blank", "noopener,noreferrer")
  }

  const handleRemoveManual = async () => {
    if (!confirm("¿Desea eliminar el Manual General de Gestión de Calidad cargado?")) return
    try {
      if (pathManual) {
        await fetch(`${(import.meta.env.VITE_API_URL || 'http://localhost:3007/api').replace(/\/+$/, '')}/media/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: pathManual })
        }).catch(() => { })
      }
      setPathManual("")
      setManualFile(null)
      await updateUnidadGestion({
        id: unidadGestionId,
        data: { pathManual: "" }
      }).unwrap()
      toast.success("Manual eliminado correctamente")
    } catch (error) {
      console.error("Error al eliminar el manual:", error)
      toast.error("Error al eliminar el manual")
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const nombre = formData.get("nombre") as string;
    const descripcion = formData.get("descripcion") as string;
    const alcance = formData.get("alcance") as string;

    const validAlcances = alcances.filter(a => a.servicio.trim() !== "");
    let updatedPathManual = pathManual;

    try {
      if (manualFile) {
        toast.loading("Subiendo nuevo Manual General...", { id: "upload-manual-edit" });
        const mediaRes = await uploadMedia({
          file: manualFile,
          targetPath: `unidades-gestion/${unidadGestionId}`
        }).unwrap();
        updatedPathManual = mediaRes.url;
        toast.success("Manual subido con éxito", { id: "upload-manual-edit" });
      }

      await updateUnidadGestion({
        id: unidadGestionId,
        data: {
          codigo: unidad?.codigo,
          nombre,
          anioISO: Number(anioISO) || new Date().getFullYear(),
          descripcion,
          alcance,
          pathManual: updatedPathManual,
          alcances: validAlcances,
          activo
        }
      }).unwrap();

      toast.success("Unidad de Gestión de Calidad actualizada");
      navigate('/inicio/unidades-gestion');
    } catch (error: any) {
      console.error("Error al actualizar Unidad de Gestión de Calidad:", error);
      toast.error(error?.data?.message || "Error al actualizar la unidad");
    }
  };

  const handleRemoveArea = async (areaId: number) => {
    if (!confirm("¿Está seguro de remover esta área asignada?")) return;
    try {
      await removerArea({ id: unidadGestionId, areaId }).unwrap();
      toast.success("Área removida correctamente");
    } catch (error) {
      console.error("Error al remover área:", error);
      toast.error("No se pudo remover el área");
    }
  };

  const openAddAreaModal = (tipo: TipoGestion) => {
    setSelectedTipo(tipo);
    setIsModalOpen(true);
  };

  if (isFetching) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !unidad) {
    return (
      <div className="flex flex-col items-center justify-center p-12 gap-4">
        <p className="text-destructive">Error al cargar la Unidad de Gestión de Calidad.</p>
        <Button variant="outline" onClick={() => navigate("/inicio/unidades-gestion")}>Volver</Button>
      </div>
    );
  }

  const estrategicas = areas.filter(a => a.tipo === TipoGestion.ESTRATEGICO);
  const operativas = areas.filter(a => a.tipo === TipoGestion.OPERATIVO);
  const apoyo = areas.filter(a => a.tipo === TipoGestion.APOYO);
  const isSaving = isUpdating || isUploading;

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="border shadow-xs">
          <CardHeader>
            <CardTitle>Editar Unidad de Gestión de Calidad</CardTitle>
            <CardDescription>
              Modifica la información general, el año de gestión ISO, el Manual General y los servicios al alcance.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <FieldGroup className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Field>
                  <FieldLabel htmlFor="codigo">Código del Sistema</FieldLabel>
                  <div className="relative">
                    <Input
                      id="codigo"
                      name="codigo"
                      defaultValue={unidad.codigo}
                      disabled
                      className="bg-muted/50 font-mono font-bold text-red-700 cursor-not-allowed"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[11px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-medium">
                      <Sparkles className="h-3 w-3 text-red-700" />
                      Autogenerado
                    </div>
                  </div>
                </Field>
                <Field className="md:col-span-2">
                  <FieldLabel htmlFor="nombre">Nombre de la Unidad de Gestión de Calidad <span className="text-destructive">*</span></FieldLabel>
                  <Input id="nombre" name="nombre" defaultValue={unidad.nombre} required disabled={isSaving} />
                </Field>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Field>
                  <FieldLabel htmlFor="anioISO">Año de Gestión (ISO) <span className="text-destructive">*</span></FieldLabel>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="anioISO"
                      type="number"
                      value={anioISO}
                      onChange={(e) => setAnioISO(Number(e.target.value))}
                      className="pl-9 font-semibold"
                      placeholder="2026"
                      required
                      disabled={isSaving}
                    />
                  </div>
                </Field>

                <Field className="md:col-span-2">
                  <FieldLabel htmlFor="descripcion">Descripción General</FieldLabel>
                  <Textarea
                    id="descripcion"
                    name="descripcion"
                    defaultValue={unidad.descripcion || ''}
                    placeholder="Breve descripción de la unidad"
                    className="min-h-[40px]"
                    disabled={isSaving}
                  />
                </Field>
              </div>

              {/* SECCIÓN ADJUNTO: MANUAL GENERAL DE GESTIÓN DE CALIDAD */}
              <div className="p-4 border rounded-xl bg-red-50/20 border-red-200 space-y-3">
                <div className="flex items-center gap-2 font-bold text-xs uppercase text-red-700">
                  <FileText className="h-4 w-4" />
                  Manual General de Gestión de Calidad (SGC)
                </div>
                <p className="text-xs text-muted-foreground">
                  Documento normativo principal del Sistema de Gestión de Calidad para el año {anioISO}.
                </p>

                {pathManual ? (
                  <div className="flex items-center justify-between p-3 border rounded-lg bg-card text-xs">
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <FileText className="h-4 w-4 text-red-700 shrink-0" />
                      <span className="font-semibold text-foreground truncate">{pathManual.split("/").pop()}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleViewManual}
                        className="h-7 px-2 text-xs gap-1 text-red-700 hover:bg-red-50"
                      >
                        <EyeIcon className="h-3.5 w-3.5" />
                        Ver Manual
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={handleRemoveManual}
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        title="Eliminar manual"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ) : manualFile ? (
                  <div className="flex items-center justify-between p-3 border rounded-lg bg-card text-xs">
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <FileText className="h-4 w-4 text-red-700 shrink-0" />
                      <span className="font-semibold text-foreground truncate">{manualFile.name}</span>
                      <span className="text-[10px] text-muted-foreground">({(manualFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setManualFile(null)}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-red-300 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors shadow-2xs">
                      <Upload className="h-3.5 w-3.5" />
                      Cargar / Reemplazar Manual General
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={(e) => setManualFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                    <span className="text-[11px] text-muted-foreground italic">Formato PDF o Word</span>
                  </div>
                )}
              </div>

              <Field>
                <FieldLabel htmlFor="alcance">Alcance General del Sistema (SGC)</FieldLabel>
                <Textarea
                  id="alcance"
                  name="alcance"
                  defaultValue={unidad.alcance || ''}
                  placeholder="Detalle el alcance de la certificación ISO..."
                  className="min-h-[60px]"
                  disabled={isSaving}
                />
              </Field>

              {/* SECCIÓN DINÁMICA DE ALCANCES Y SERVICIOS ISO */}
              <div className="pt-2 border-t space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold uppercase tracking-wider text-foreground">
                      Servicios al Alcance ISO ({alcances.length})
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Servicios incluidos en la certificación de calidad.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addAlcance}
                    className="text-xs font-semibold gap-1 text-red-700 border-red-200 hover:bg-red-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar Servicio
                  </Button>
                </div>

                {alcances.length === 0 ? (
                  <div className="p-4 text-center border border-dashed rounded-lg bg-muted/20 text-xs text-muted-foreground">
                    No hay servicios al alcance agregados. Haz clic en <strong className="text-red-700">+ Agregar Servicio</strong> para añadir uno.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {alcances.map((alc, index) => (
                      <div key={index} className="p-3 border rounded-lg bg-card space-y-2 relative group">
                        <div className="flex items-center justify-between gap-2">
                          <Input
                            placeholder="Nombre del Servicio (ej: ORIENTACIÓN JURÍDICA)"
                            value={alc.servicio}
                            onChange={(e) => updateAlcanceItem(index, "servicio", e.target.value)}
                            className="font-bold text-xs uppercase"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => removeAlcanceItem(index)}
                            className="text-muted-foreground hover:text-destructive shrink-0"
                            title="Eliminar servicio"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>

                        <Textarea
                          placeholder="Descripción del alcance para este servicio..."
                          value={alc.descripcion || ''}
                          onChange={(e) => updateAlcanceItem(index, "descripcion", e.target.value)}
                          className="text-xs min-h-[50px]"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </FieldGroup>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate('/inicio/unidades-gestion')} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" className="bg-red-700 hover:bg-red-800 text-white font-semibold min-w-[140px]" disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Actualizando...
              </>
            ) : (
              "Guardar Cambios"
            )}
          </Button>
        </div>
      </form>

      {/* GESTIÓN DE ÁREAS ASIGNADAS */}
      <Card className="border shadow-xs">
        <CardHeader>
          <CardTitle>Áreas Involucradas</CardTitle>
          <CardDescription>
            Administra las áreas asociadas clasificadas por tipo de gestión.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Estratégicas */}
            <div className="space-y-3 p-4 border rounded-lg bg-rose-50/20 border-rose-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-xs uppercase text-rose-700">
                  <Target className="h-4 w-4" />
                  Estratégicas ({estrategicas.length})
                </div>
                <Button size="xs" variant="outline" onClick={() => openAddAreaModal(TipoGestion.ESTRATEGICO)}>
                  + Agregar
                </Button>
              </div>
              <div className="space-y-1.5 pt-2">
                {estrategicas.map(uga => (
                  <div key={uga.id} className="flex items-center justify-between p-2 text-xs bg-white rounded border shadow-2xs font-medium">
                    <span>{uga.area.nombre}</span>
                    <Button type="button" variant="ghost" size="icon-xs" onClick={() => handleRemoveArea(uga.area.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                ))}
                {estrategicas.length === 0 && <p className="text-xs text-muted-foreground italic text-center py-2">Sin áreas estratégicas</p>}
              </div>
            </div>

            {/* Operativas */}
            <div className="space-y-3 p-4 border rounded-lg bg-amber-50/20 border-amber-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-xs uppercase text-amber-700">
                  <Settings className="h-4 w-4" />
                  Operativas ({operativas.length})
                </div>
                <Button size="xs" variant="outline" onClick={() => openAddAreaModal(TipoGestion.OPERATIVO)}>
                  + Agregar
                </Button>
              </div>
              <div className="space-y-1.5 pt-2">
                {operativas.map(uga => (
                  <div key={uga.id} className="flex items-center justify-between p-2 text-xs bg-white rounded border shadow-2xs font-medium">
                    <span>{uga.area.nombre}</span>
                    <Button type="button" variant="ghost" size="icon-xs" onClick={() => handleRemoveArea(uga.area.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                ))}
                {operativas.length === 0 && <p className="text-xs text-muted-foreground italic text-center py-2">Sin áreas operativas</p>}
              </div>
            </div>

            {/* Apoyo */}
            <div className="space-y-3 p-4 border rounded-lg bg-blue-50/20 border-blue-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-xs uppercase text-blue-700">
                  <Users className="h-4 w-4" />
                  Apoyo ({apoyo.length})
                </div>
                <Button size="xs" variant="outline" onClick={() => openAddAreaModal(TipoGestion.APOYO)}>
                  + Agregar
                </Button>
              </div>
              <div className="space-y-1.5 pt-2">
                {apoyo.map(uga => (
                  <div key={uga.id} className="flex items-center justify-between p-2 text-xs bg-white rounded border shadow-2xs font-medium">
                    <span>{uga.area.nombre}</span>
                    <Button type="button" variant="ghost" size="icon-xs" onClick={() => handleRemoveArea(uga.area.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                ))}
                {apoyo.length === 0 && <p className="text-xs text-muted-foreground italic text-center py-2">Sin áreas de apoyo</p>}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <AsignarAreaModal
        unidadGestionId={unidadGestionId}
        tipo={selectedTipo}
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
      />
    </div>
  )
}
