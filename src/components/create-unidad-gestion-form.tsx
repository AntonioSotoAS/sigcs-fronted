import { useState } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useNavigate } from "react-router-dom"
import { useCreateUnidadGestionMutation, useAsignarAreaMutation } from "@/modules/unidad-gestion/api/unidadGestionApi"
import { Loader2, X, Target, Settings, Users, Trash2 } from "lucide-react"
import toast from "react-hot-toast"
import { AreaCombobox } from "@/components/area-combobox"
import { TipoGestion } from "@/modules/unidad-gestion/types"
import { useGetAreasQuery } from "@/modules/area/api/areaApi"

export function CreateUnidadGestionForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const navigate = useNavigate();
  const [createUnidadGestion, { isLoading: isCreating }] = useCreateUnidadGestionMutation();
  const [asignarArea, { isLoading: isAssigning }] = useAsignarAreaMutation();
  const isLoading = isCreating || isAssigning;
  const [activo, setActivo] = useState(true);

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

    const codigo = formData.get("codigo") as string;
    const nombre = formData.get("nombre") as string;
    const descripcion = formData.get("descripcion") as string;
    const alcance = formData.get("alcance") as string;

    try {
      const result = await createUnidadGestion({
        codigo,
        nombre,
        descripcion,
        alcance,
        activo
      }).unwrap();

      // Assign areas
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

      if (assignments.length > 0) {
        await Promise.all(assignments);
      }

      toast.success("Unidad de Gestión de Calidad creada exitosamente");
      // Redirect to edit view to continue with area assignments
      navigate(`/inicio/unidades-gestion/${result.id}/editar`);
    } catch (error: any) {
      console.error("Error al crear unidad:", error);
      const errorMessage = error?.data?.message || "Hubo un error al crear la unidad";
      toast.error(errorMessage);
    }
  };


  return (
    <form className={cn("w-full max-w-6xl mx-auto flex flex-col gap-8", className)} onSubmit={handleSubmit} {...props}>
      {/* SECCIÓN 1: DATOS BÁSICOS */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">1</div>
            <CardTitle className="text-lg">Crear Nueva Unidad de Gestión de Calidad</CardTitle>
          </div>
          <CardDescription>
            Configura una nueva unidad de gestión de calidad para el sistema.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4">
              <Field>
                <FieldLabel htmlFor="codigo">Código de la Unidad *</FieldLabel>
                <Input id="codigo" name="codigo" placeholder="ej. UG-SSC" maxLength={20} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="nombre">Nombre de la Unidad *</FieldLabel>
                <Input id="nombre" name="nombre" placeholder="ej. Segunda Sala Civil" maxLength={150} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="descripcion">Descripción (Opcional)</FieldLabel>
                <Input id="descripcion" name="descripcion" placeholder="Descripción detallada de la unidad" maxLength={255} />
              </Field>
              <Field>
                <FieldLabel htmlFor="alcance">Alcance del SGC *</FieldLabel>
                <Textarea
                  id="alcance"
                  name="alcance"
                  placeholder="Prestación del servicio de administración de justicia..."
                  className="min-h-[100px]"
                  required
                />
              </Field>
              <div className="flex items-center space-x-2 pt-2">
                <Checkbox
                  id="activo"
                  checked={activo}
                  onCheckedChange={(checked) => setActivo(checked as boolean)}
                />
                <label
                  htmlFor="activo"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Unidad Activa
                </label>
              </div>
            </div>
          </FieldGroup>
        </CardContent>
      </Card>

      {/* SECCIÓN 2: ESTRUCTURA DE PROCESOS */}
      <Card className="border-t-4 border-t-primary/20">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">2</div>
            <CardTitle className="text-lg">Asignación Inicial de Áreas (Opcional)</CardTitle>
          </div>
          <CardDescription>
            Define las áreas que conformarán la estructura de procesos de esta unidad. Puedes hacerlo ahora o más tarde editando la unidad.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Columna Estratégicos */}
            <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50/30 dark:border-rose-900/50 dark:bg-rose-950/10 p-4">
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 mb-2 font-medium">
                <Target className="h-5 w-5" />
                <h3>Estratégicos</h3>
              </div>

              <div className="flex flex-col gap-2 min-h-[120px]">
                {areasEstrategicasIds.map((id) => {
                  const area = allAreas.find(a => a.id === id);
                  return (
                    <div key={id} className="flex items-center justify-between bg-white dark:bg-zinc-900 border rounded-md p-2 pl-3 shadow-sm text-sm">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                        <span>{area?.nombre || 'Cargando...'}</span>
                      </div>
                      <Button type="button" variant="ghost" size="icon-xs" onClick={() => removeArea(id, TipoGestion.ESTRATEGICO)} className="h-6 w-6 text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )
                })}
              </div>

              <div className="mt-auto">
                <AreaCombobox
                  value={undefined}
                  onChange={(id) => { if (id) setAreasEstrategicasIds(prev => [...prev, id]) }}
                  disabled={isLoading}
                  excludeIds={allSelectedIds}
                />
              </div>
            </div>

            {/* Columna Operativos */}
            <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/30 dark:border-amber-900/50 dark:bg-amber-950/10 p-4">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 mb-2 font-medium">
                <Settings className="h-5 w-5" />
                <h3>Operativos</h3>
              </div>

              <div className="flex flex-col gap-2 min-h-[120px]">
                {areasOperativasIds.map((id) => {
                  const area = allAreas.find(a => a.id === id);
                  return (
                    <div key={id} className="flex items-center justify-between bg-white dark:bg-zinc-900 border rounded-md p-2 pl-3 shadow-sm text-sm">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        <span>{area?.nombre || 'Cargando...'}</span>
                      </div>
                      <Button type="button" variant="ghost" size="icon-xs" onClick={() => removeArea(id, TipoGestion.OPERATIVO)} className="h-6 w-6 text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )
                })}
              </div>

              <div className="mt-auto">
                <AreaCombobox
                  value={undefined}
                  onChange={(id) => { if (id) setAreasOperativasIds(prev => [...prev, id]) }}
                  disabled={isLoading}
                  excludeIds={allSelectedIds}
                />
              </div>
            </div>

            {/* Columna Apoyo */}
            <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/30 dark:border-blue-900/50 dark:bg-blue-950/10 p-4">
              <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-2 font-medium">
                <Users className="h-5 w-5" />
                <h3>Apoyo</h3>
              </div>

              <div className="flex flex-col gap-2 min-h-[120px]">
                {areasApoyoIds.map((id) => {
                  const area = allAreas.find(a => a.id === id);
                  return (
                    <div key={id} className="flex items-center justify-between bg-white dark:bg-zinc-900 border rounded-md p-2 pl-3 shadow-sm text-sm">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                        <span>{area?.nombre || 'Cargando...'}</span>
                      </div>
                      <Button type="button" variant="ghost" size="icon-xs" onClick={() => removeArea(id, TipoGestion.APOYO)} className="h-6 w-6 text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )
                })}
              </div>

              <div className="mt-auto">
                <AreaCombobox
                  value={undefined}
                  onChange={(id) => { if (id) setAreasApoyoIds(prev => [...prev, id]) }}
                  disabled={isLoading}
                  excludeIds={allSelectedIds}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SECCIÓN DE BOTONES */}
      <div className="flex justify-end gap-4 mt-2">
        <Button type="button" variant="outline" onClick={() => navigate('/inicio/unidades-gestion')} disabled={isLoading}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isLoading} size="lg">
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Guardar y Crear Unidad
        </Button>
      </div>
    </form >
  )
}


