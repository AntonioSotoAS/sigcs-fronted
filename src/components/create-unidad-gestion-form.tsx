import { useState } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useNavigate } from "react-router-dom"
import {
  useCreateUnidadGestionMutation,
  useUpdateUnidadGestionMutation,
  useAsignarAreaMutation,
  useGetUnidadesGestionQuery
} from "@/modules/unidad-gestion/api/unidadGestionApi"
import { useUploadMediaMutation } from "@/modules/media/api/mediaApi"
import { Loader2, Plus, Trash2, Calendar, Target, Settings, Users, FileText, Upload, Sparkles } from "lucide-react"
import toast from "react-hot-toast"
import { AreaCombobox } from "@/components/area-combobox"
import { TipoGestion, type AlcanceDetalle } from "@/modules/unidad-gestion/types"
import { useGetAreasQuery } from "@/modules/area/api/areaApi"

export function CreateUnidadGestionForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const navigate = useNavigate();
  const { data: unidades = [] } = useGetUnidadesGestionQuery();
  const [createUnidadGestion, { isLoading: isCreating }] = useCreateUnidadGestionMutation();
  const [updateUnidadGestion, { isLoading: isUpdating }] = useUpdateUnidadGestionMutation();
  const [uploadMedia, { isLoading: isUploading }] = useUploadMediaMutation();
  const [asignarArea, { isLoading: isAssigning }] = useAsignarAreaMutation();
  const isLoading = isCreating || isUpdating || isUploading || isAssigning;
  const [activo] = useState(true);

  const [anioISO, setAnioISO] = useState<number>(new Date().getFullYear());

  // Archivo del Manual General de Gestión de Calidad
  const [manualFile, setManualFile] = useState<File | null>(null);

  // Lista dinámica de alcances/servicios de calidad (Inicia vacía por indicación del usuario)
  const [alcances, setAlcances] = useState<AlcanceDetalle[]>([]);

  const autoCodigo = `UG-${anioISO}-${String(unidades.length + 1).padStart(3, '0')}`;

  const addAlcance = () => {
    setAlcances(prev => [...prev, { servicio: "", descripcion: "" }]);
  };

  const removeAlcance = (index: number) => {
    setAlcances(prev => prev.filter((_, i) => i !== index));
  };

  const updateAlcance = (index: number, field: keyof AlcanceDetalle, value: string) => {
    setAlcances(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const { data: allAreas = [] } = useGetAreasQuery();

  // States for areas
  const [areasEstrategicasIds, setAreasEstrategicasIds] = useState<number[]>([]);
  const [areasOperativasIds, setAreasOperativasIds] = useState<number[]>([]);
  const [areasApoyoIds, setAreasApoyoIds] = useState<number[]>([]);

  const allSelectedIds = [...areasEstrategicasIds, ...areasOperativasIds, ...areasApoyoIds];

  const removeArea = (id: number, type: TipoGestion) => {
    if (type === TipoGestion.ESTRATEGICO) setAreasEstrategicasIds(prev => prev.filter(i => i !== id));
    if (type === TipoGestion.OPERATIVO) setAreasOperativasIds(prev => prev.filter(i => i !== id));
    if (type === TipoGestion.APOYO) setAreasApoyoIds(prev => prev.filter(i => i !== id));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const nombre = formData.get("nombre") as string;
    const descripcion = formData.get("descripcion") as string;
    const alcance = formData.get("alcance") as string;

    const validAlcances = alcances.filter(a => a.servicio.trim() !== "");

    try {
      // 1. Crear registro inicial con código autogenerado
      const result = await createUnidadGestion({
        codigo: autoCodigo,
        nombre,
        anioISO: Number(anioISO) || new Date().getFullYear(),
        descripcion,
        alcance,
        alcances: validAlcances,
        activo
      }).unwrap();

      let uploadedManualPath = "";

      // 2. Subir Manual si se adjuntó un archivo
      if (manualFile) {
        toast.loading("Subiendo Manual General de Gestión...", { id: "upload-manual" });
        const mediaRes = await uploadMedia({
          file: manualFile,
          targetPath: `unidades-gestion/${result.id}`
        }).unwrap();
        uploadedManualPath = mediaRes.url;

        await updateUnidadGestion({
          id: result.id,
          data: { pathManual: uploadedManualPath }
        }).unwrap();

        toast.success("Manual subido con éxito", { id: "upload-manual" });
      }

      // 3. Asignar áreas
      const assignments: Promise<any>[] = [];
      areasEstrategicasIds.forEach(areaId => {
        assignments.push(asignarArea({ id: result.id, data: { areaId, tipo: TipoGestion.ESTRATEGICO, orden: 0 } }).unwrap());
      });
      areasOperativasIds.forEach(areaId => {
        assignments.push(asignarArea({ id: result.id, data: { areaId, tipo: TipoGestion.OPERATIVO, orden: 0 } }).unwrap());
      });
      areasApoyoIds.forEach(areaId => {
        assignments.push(asignarArea({ id: result.id, data: { areaId, tipo: TipoGestion.APOYO, orden: 0 } }).unwrap());
      });

      await Promise.all(assignments);

      toast.success("Unidad de Gestión de Calidad creada exitosamente");
      navigate(`/inicio/unidades-gestion/${result.id}/editar`);
    } catch (error: any) {
      console.error("Error al crear Unidad de Gestión de Calidad:", error);
      toast.error(error?.data?.message || "Error al crear la unidad");
    }
  };

  return (
    <form className={cn("flex flex-col gap-6", className)} onSubmit={handleSubmit} {...props}>
      <div className="flex flex-col gap-6">
        <Card className="border shadow-xs">
          <CardHeader>
            <CardTitle className="text-lg">Crear Nueva Unidad de Gestión de Calidad</CardTitle>
            <CardDescription>
              Configura la unidad por año ISO, adjunta el Manual General de Gestión de Calidad e integra sus servicios al alcance.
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
                      value={autoCodigo}
                      disabled
                      className="bg-muted/50 font-mono font-bold text-red-700"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[11px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-medium">
                      <Sparkles className="h-3 w-3 text-red-700" />
                      Autogenerado
                    </div>
                  </div>
                </Field>
                <Field className="md:col-span-2">
                  <FieldLabel htmlFor="nombre">Nombre de la Unidad de Gestión de Calidad <span className="text-destructive">*</span></FieldLabel>
                  <Input id="nombre" name="nombre" placeholder="Ej: Unidad de Gestión de Calidad Judicial 2026" required disabled={isLoading} />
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
                      disabled={isLoading}
                    />
                  </div>
                </Field>

                <Field className="md:col-span-2">
                  <FieldLabel htmlFor="descripcion">Descripción General</FieldLabel>
                  <Textarea
                    id="descripcion"
                    name="descripcion"
                    placeholder="Breve resumen del propósito de esta unidad de gestión de calidad"
                    className="min-h-[40px]"
                    disabled={isLoading}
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
                  Adjunta el documento normativo del Manual General correspondiente a este año de gestión.
                </p>

                {manualFile ? (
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
                      title="Quitar manual seleccionado"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-red-300 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors shadow-2xs">
                      <Upload className="h-3.5 w-3.5" />
                      Seleccionar Archivo del Manual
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
                  placeholder="Detalle el alcance de la certificación ISO o sistema de calidad para esta unidad..."
                  className="min-h-[60px]"
                  disabled={isLoading}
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
                      Define los servicios integrados al alcance de la certificación.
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
                            onChange={(e) => updateAlcance(index, "servicio", e.target.value)}
                            className="font-bold text-xs uppercase"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => removeAlcance(index)}
                            className="text-muted-foreground hover:text-destructive shrink-0"
                            title="Eliminar servicio"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>

                        <Textarea
                          placeholder="Descripción del alcance para este servicio..."
                          value={alc.descripcion}
                          onChange={(e) => updateAlcance(index, "descripcion", e.target.value)}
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

        {/* ASIGNACIÓN DE ÁREAS */}
        <Card className="border shadow-xs">
          <CardHeader>
            <CardTitle className="text-lg">Asignación de Áreas Operativas</CardTitle>
            <CardDescription>
              Selecciona las áreas estratégicas, operativas y de apoyo para esta Unidad de Gestión de Calidad.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Estratégicas */}
              <div className="space-y-3 p-4 border rounded-lg bg-rose-50/20 border-rose-200">
                <div className="flex items-center gap-2 font-bold text-xs uppercase text-rose-700">
                  <Target className="h-4 w-4" />
                  Estratégicas
                </div>
                <AreaCombobox
                  value={undefined}
                  onChange={(val) => {
                    if (val && !areasEstrategicasIds.includes(val)) {
                      setAreasEstrategicasIds([...areasEstrategicasIds, val]);
                    }
                  }}
                  excludeIds={allSelectedIds}
                  disabled={isLoading}
                />
                <div className="space-y-1.5 pt-2">
                  {areasEstrategicasIds.map(id => {
                    const area = allAreas.find(a => a.id === id);
                    return (
                      <div key={id} className="flex items-center justify-between p-2 text-xs bg-white rounded border shadow-2xs font-medium">
                        <span>{area?.nombre}</span>
                        <Button type="button" variant="ghost" size="icon-xs" onClick={() => removeArea(id, TipoGestion.ESTRATEGICO)}>
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Operativas */}
              <div className="space-y-3 p-4 border rounded-lg bg-amber-50/20 border-amber-200">
                <div className="flex items-center gap-2 font-bold text-xs uppercase text-amber-700">
                  <Settings className="h-4 w-4" />
                  Operativas
                </div>
                <AreaCombobox
                  value={undefined}
                  onChange={(val) => {
                    if (val && !areasOperativasIds.includes(val)) {
                      setAreasOperativasIds([...areasOperativasIds, val]);
                    }
                  }}
                  excludeIds={allSelectedIds}
                  disabled={isLoading}
                />
                <div className="space-y-1.5 pt-2">
                  {areasOperativasIds.map(id => {
                    const area = allAreas.find(a => a.id === id);
                    return (
                      <div key={id} className="flex items-center justify-between p-2 text-xs bg-white rounded border shadow-2xs font-medium">
                        <span>{area?.nombre}</span>
                        <Button type="button" variant="ghost" size="icon-xs" onClick={() => removeArea(id, TipoGestion.OPERATIVO)}>
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Apoyo */}
              <div className="space-y-3 p-4 border rounded-lg bg-blue-50/20 border-blue-200">
                <div className="flex items-center gap-2 font-bold text-xs uppercase text-blue-700">
                  <Users className="h-4 w-4" />
                  Apoyo
                </div>
                <AreaCombobox
                  value={undefined}
                  onChange={(val) => {
                    if (val && !areasApoyoIds.includes(val)) {
                      setAreasApoyoIds([...areasApoyoIds, val]);
                    }
                  }}
                  excludeIds={allSelectedIds}
                  disabled={isLoading}
                />
                <div className="space-y-1.5 pt-2">
                  {areasApoyoIds.map(id => {
                    const area = allAreas.find(a => a.id === id);
                    return (
                      <div key={id} className="flex items-center justify-between p-2 text-xs bg-white rounded border shadow-2xs font-medium">
                        <span>{area?.nombre}</span>
                        <Button type="button" variant="ghost" size="icon-xs" onClick={() => removeArea(id, TipoGestion.APOYO)}>
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate('/inicio/unidades-gestion')} disabled={isLoading}>
            Cancelar
          </Button>
          <Button type="submit" className="bg-red-700 hover:bg-red-800 text-white font-semibold min-w-[140px]" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : (
              "Guardar Unidad"
            )}
          </Button>
        </div>
      </div>
    </form>
  )
}
