import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, ShieldCheck } from "lucide-react"
import { useUpdateRolMutation, useGetRolQuery } from "@/modules/rol/api/rolApi"
import toast from "react-hot-toast"

interface EditRoleFormProps extends React.ComponentProps<"div"> {
  roleId: number;
}

export function EditRoleForm({
  roleId,
  className,
  ...props
}: EditRoleFormProps) {
  const navigate = useNavigate();
  const { data: role, isLoading: isFetching, isError } = useGetRolQuery(roleId);
  const [updateRol, { isLoading: isUpdating }] = useUpdateRolMutation();
  const [activo, setActivo] = useState(true);

  useEffect(() => {
    if (role) {
      setActivo(role.activo);
    }
  }, [role]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const nombre = formData.get("nombre") as string;
    const descripcion = formData.get("descripcion") as string;

    try {
      await updateRol({ id: roleId, data: { nombre, descripcion, activo } }).unwrap();
      toast.success("Rol actualizado exitosamente");
      navigate("/inicio/roles"); // Volver a la tabla
    } catch (error: any) {
      console.error("Error al actualizar rol:", error);
      const errorMessage = error?.data?.message || "Hubo un error al actualizar el rol";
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

  if (isError || !role) {
    return (
      <Card className={cn("w-full max-w-2xl mx-auto flex flex-col justify-center items-center h-64 gap-4", className)} {...props}>
        <p className="text-destructive">Error al cargar la información del rol.</p>
        <Button variant="outline" onClick={() => navigate("/inicio/roles")}>Volver</Button>
      </Card>
    );
  }

  return (
    <Card className={cn("w-full max-w-2xl mx-auto", className)} {...props}>
      <CardHeader>
        <CardTitle>Editar Rol</CardTitle>
        <CardDescription>
          Modifica la información y estado de este rol.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4">
              <Field>
                <FieldLabel htmlFor="nombre">Nombre del Rol</FieldLabel>
                <Input id="nombre" name="nombre" defaultValue={role.nombre} placeholder="ej. SUPERADMIN" maxLength={50} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="descripcion">Descripción (Opcional)</FieldLabel>
                <Input id="descripcion" name="descripcion" defaultValue={role.descripcion} placeholder="Descripción detallada del rol" maxLength={255} />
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
                  Rol Activo
                </label>
              </div>
            </div>
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-4 pt-4 border-t">
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full sm:w-auto gap-2 text-red-700 bg-red-50 hover:bg-red-100 border border-red-200"
                    onClick={() => navigate(`/inicio/roles-vista?rolId=${roleId}`)}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Asignar Vistas y Permisos
                  </Button>
                  <div className="flex gap-3 w-full sm:w-auto justify-end">
                    <Button type="button" variant="outline" onClick={() => navigate(-1)} disabled={isUpdating}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={isUpdating} className="bg-red-700 hover:bg-red-800 text-white">
                      {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Guardar Cambios
                    </Button>
                  </div>
                </div>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
        )
}

