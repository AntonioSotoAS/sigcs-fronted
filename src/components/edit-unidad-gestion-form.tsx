import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, Trash2, ChevronRight, Target, Settings, Users } from "lucide-react"
import toast from "react-hot-toast"
import {
  useGetUnidadGestionQuery,
  useUpdateUnidadGestionMutation,
  useListarAreasAsignadasQuery,
  useRemoverAreaMutation
} from "@/modules/unidad-gestion/api/unidadGestionApi"
import { TipoGestion } from "@/modules/unidad-gestion/types"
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
  const { data: areas = [], isLoading: isLoadingAreas } = useListarAreasAsignadasQuery(unidadGestionId);

  const [updateUnidadGestion, { isLoading: isUpdating }] = useUpdateUnidadGestionMutation();
  const [removerArea] = useRemoverAreaMutation();

  const [activo, setActivo] = useState(true);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTipo, setSelectedTipo] = useState<TipoGestion>(TipoGestion.OPERATIVO);

  useEffect(() => {
    if (unidad) {
      setActivo(unidad.activo);
    }
  }, [unidad]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const codigo = formData.get("codigo") as string;
    const nombre = formData.get("nombre") as string;
    const descripcion = formData.get("descripcion") as string;
    const alcance = formData.get("alcance") as string;

    try {
      await updateUnidadGestion({
        id: unidadGestionId,
        data: {
          codigo,
          nombre,
          descripcion,
          alcance,
          activo
        }
      }).unwrap();

      toast.success("Unidad de Gestión de Calidad actualizada");
      navigate('/inicio/unidades-gestion');
    } catch (error: any) {
      console.error("Error al actualizar unidad:", error);
      const errorMessage = error?.data?.message || "Hubo un error al actualizar";
      toast.error(errorMessage);
    }
  };

  const handleOpenAsignarModal = (tipo: TipoGestion) => {
    setSelectedTipo(tipo);
    setIsModalOpen(true);
  }

  const handleRemoveArea = async (areaId: number) => {
    try {
      await removerArea({ id: unidadGestionId, areaId }).unwrap();
      toast.success("Área removida de la estructura");
    } catch (error: any) {
      toast.error("Error al remover el área");
    }
  }

  if (isFetching) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !unidad) {
    return (
      <div className="flex flex-col justify-center items-center h-64 gap-4">
        <p className="text-destructive">Error al cargar la Unidad de Gestión de Calidad.</p>
        <Button variant="outline" onClick={() => navigate("/inicio/unidades-gestion")}>Volver</Button>
      </div>
    );
  }

  // Filter areas by type
  const areasEstrategicas = areas.filter(a => a.tipo === TipoGestion.ESTRATEGICO);
  const areasOperativas = areas.filter(a => a.tipo === TipoGestion.OPERATIVO);
  const areasApoyo = areas.filter(a => a.tipo === TipoGestion.APOYO);

  return (
    <div className={cn("w-full max-w-6xl mx-auto flex flex-col gap-8", className)} {...props}>
      {/* SECCIÓN 1: DATOS BÁSICOS */}
      <Card>
        <CardHeader>
          <CardTitle>Editar Unidad de Gestión de Calidad</CardTitle>
          <CardDescription>
            Modifica la información general de esta unidad de gestión de calidad.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
            <FieldGroup>
              <div className="grid grid-cols-1 gap-4">
                <Field>
                  <FieldLabel htmlFor="codigo">Código de la Unidad *</FieldLabel>
                  <Input id="codigo" name="codigo" defaultValue={unidad.codigo} maxLength={20} required />
                </Field>
                <Field>
                  <FieldLabel htmlFor="nombre">Nombre de la Unidad *</FieldLabel>
                  <Input id="nombre" name="nombre" defaultValue={unidad.nombre} maxLength={150} required />
                </Field>
                <Field>
                  <FieldLabel htmlFor="descripcion">Descripción (Opcional)</FieldLabel>
                  <Input id="descripcion" name="descripcion" defaultValue={unidad.descripcion} maxLength={255} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="alcance">Alcance del SGC *</FieldLabel>
                  <Textarea
                    id="alcance"
                    name="alcance"
                    defaultValue={unidad.alcance}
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
              <div className="flex justify-end gap-4 mt-4">
                <Button type="button" variant="outline" onClick={() => navigate('/inicio/unidades-gestion')} disabled={isUpdating}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={isUpdating}>
                  {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Guardar Cambios
                </Button>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      {/* SECCIÓN 2: ESTRUCTURA DE PROCESOS */}
      <Card className="border-t-4 border-t-primary/20">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">2</div>
            <CardTitle className="text-lg">Configurar estructura de procesos</CardTitle>
          </div>
          <CardDescription>
            Define las áreas que conformarán la estructura de procesos de esta unidad, categorizadas por su rol.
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
                {areasEstrategicas.map((ua) => (
                  <div key={ua.id} className="flex items-center justify-between bg-white dark:bg-zinc-900 border rounded-md p-2 pl-3 shadow-sm text-sm">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                      <span>{ua.area.nombre}</span>
                    </div>
                    <Button variant="ghost" size="icon-xs" onClick={() => handleRemoveArea(ua.area.id)} className="h-6 w-6 text-muted-foreground hover:text-destructive">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>

              <Button
                variant="ghost"
                className="w-full justify-between mt-auto bg-white/50 dark:bg-zinc-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/30 text-rose-600 dark:text-rose-400"
                onClick={() => handleOpenAsignarModal(TipoGestion.ESTRATEGICO)}
              >
                Asignar área <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            {/* Columna Operativos */}
            <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/30 dark:border-amber-900/50 dark:bg-amber-950/10 p-4">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 mb-2 font-medium">
                <Settings className="h-5 w-5" />
                <h3>Operativos</h3>
              </div>

              <div className="flex flex-col gap-2 min-h-[120px]">
                {areasOperativas.map((ua) => (
                  <div key={ua.id} className="flex items-center justify-between bg-white dark:bg-zinc-900 border rounded-md p-2 pl-3 shadow-sm text-sm">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      <span>{ua.area.nombre}</span>
                    </div>
                    <Button variant="ghost" size="icon-xs" onClick={() => handleRemoveArea(ua.area.id)} className="h-6 w-6 text-muted-foreground hover:text-destructive">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>

              <Button
                variant="ghost"
                className="w-full justify-between mt-auto bg-white/50 dark:bg-zinc-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/30 text-amber-600 dark:text-amber-400"
                onClick={() => handleOpenAsignarModal(TipoGestion.OPERATIVO)}
              >
                Asignar área <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            {/* Columna Apoyo */}
            <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/30 dark:border-blue-900/50 dark:bg-blue-950/10 p-4">
              <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-2 font-medium">
                <Users className="h-5 w-5" />
                <h3>Apoyo</h3>
              </div>

              <div className="flex flex-col gap-2 min-h-[120px]">
                {areasApoyo.map((ua) => (
                  <div key={ua.id} className="flex items-center justify-between bg-white dark:bg-zinc-900 border rounded-md p-2 pl-3 shadow-sm text-sm">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                      <span>{ua.area.nombre}</span>
                    </div>
                    <Button variant="ghost" size="icon-xs" onClick={() => handleRemoveArea(ua.area.id)} className="h-6 w-6 text-muted-foreground hover:text-destructive">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>

              <Button
                variant="ghost"
                className="w-full justify-between mt-auto bg-white/50 dark:bg-zinc-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                onClick={() => handleOpenAsignarModal(TipoGestion.APOYO)}
              >
                Asignar área <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

          </div>
        </CardContent>
      </Card>

      <AsignarAreaModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        unidadGestionId={unidadGestionId}
        tipo={selectedTipo}
      />
    </div>
  )
}

