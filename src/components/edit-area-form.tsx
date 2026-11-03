import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2 } from "lucide-react"
import { useUpdateAreaMutation, useGetAreaQuery } from "@/modules/area/api/areaApi"
import toast from "react-hot-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { UserCombobox } from "@/components/user-combobox"

interface EditAreaFormProps extends React.ComponentProps<"div"> {
  areaId: number;
}

export function EditAreaForm({
  areaId,
  className,
  ...props
}: EditAreaFormProps) {
  const navigate = useNavigate();
  const { data: area, isLoading: isFetching, isError } = useGetAreaQuery(areaId);
  const [updateArea, { isLoading: isUpdating }] = useUpdateAreaMutation();
  const [activo, setActivo] = useState(true);
  const [tipo, setTipo] = useState<string>("");
  const [responsableId, setResponsableId] = useState<number | undefined>();

  useEffect(() => {
    if (area) {
      setActivo(area.activo);
      if (area.tipo) setTipo(area.tipo);
      if (area.responsable?.id) setResponsableId(area.responsable.id);
    }
  }, [area]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const nombre = (formData.get("nombre") as string).toUpperCase();
    const descripcion = formData.get("descripcion") as string;

    if (!tipo) {
      toast.error("Por favor selecciona un tipo de área");
      return;
    }

    try {
      await updateArea({ id: areaId, data: { nombre, tipo, descripcion, responsableId, activo } }).unwrap();
      toast.success("Área actualizada exitosamente");
      navigate("/inicio/areas");
    } catch (error: any) {
      console.error("Error al actualizar área:", error);
      const errorMessage = error?.data?.message || "Hubo un error al actualizar el área";
      toast.error(errorMessage);
    }
  };

  if (isFetching) {
    return (
      <Card className={cn("w-full max-w-2xl mx-auto flex justify-center items-center h-64", className)} {...props}>
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </Card>
    );
  }

  if (isError || !area) {
    return (
      <Card className={cn("w-full max-w-2xl mx-auto flex flex-col justify-center items-center h-64 gap-4", className)} {...props}>
        <p className="text-destructive">Error al cargar la información del área.</p>
        <Button variant="outline" onClick={() => navigate("/inicio/areas")}>Volver</Button>
      </Card>
    );
  }

  return (
    <Card className={cn("w-full max-w-2xl mx-auto", className)} {...props}>
      <CardHeader>
        <CardTitle>Editar Área</CardTitle>
        <CardDescription>
          Modifica la información y estado de esta área.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4">
              <Field>
                <FieldLabel htmlFor="nombre">Nombre del Área</FieldLabel>
                <Input id="nombre" name="nombre" defaultValue={area.nombre} className="uppercase" placeholder="EJ. RECURSOS HUMANOS" maxLength={100} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="tipo">Tipo de Área</FieldLabel>
                <Select value={tipo} onValueChange={(v) => v != null && setTipo(v)}>
                  <SelectTrigger id="tipo">
                    <SelectValue placeholder="Selecciona un tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AREA/OFICINA">AREA/OFICINA</SelectItem>
                    <SelectItem value="UNIDAD">UNIDAD</SelectItem>
                    <SelectItem value="PRESIDENCIA">PRESIDENCIA</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="responsable">Responsable del Área (Opcional)</FieldLabel>
                <UserCombobox globalCatalog value={responsableId} onChange={setResponsableId} disabled={isUpdating} />
              </Field>
              <Field className="md:col-span-2">
                <FieldLabel htmlFor="descripcion">Descripción (Opcional)</FieldLabel>
                <Input id="descripcion" name="descripcion" defaultValue={area.descripcion} placeholder="Descripción detallada del área" maxLength={255} />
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
                  Área Activa
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-4 mt-4">
              <Button type="button" variant="outline" onClick={() => navigate(-1)} disabled={isUpdating}>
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
  )
}


