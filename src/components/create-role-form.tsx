import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2 } from "lucide-react"
import { useCreateRolMutation } from "@/modules/rol/api/rolApi"
import toast from "react-hot-toast"

export function CreateRoleForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const navigate = useNavigate();
  const [createRol, { isLoading }] = useCreateRolMutation();
  const [activo, setActivo] = useState(true);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const nombre = formData.get("nombre") as string;
    const descripcion = formData.get("descripcion") as string;

    try {
      await createRol({ nombre, descripcion, activo }).unwrap();
      toast.success("Rol creado exitosamente");
      navigate("/dashboard/roles"); // O la ruta correcta a la tabla
    } catch (error: any) {
      console.error("Error al crear rol:", error);
      const errorMessage = error?.data?.message || "Hubo un error al crear el rol";
      toast.error(errorMessage);
    }
  };

  return (
    <Card className={cn("w-full max-w-2xl mx-auto", className)} {...props}>
      <CardHeader>
        <CardTitle>Crear Nuevo Rol</CardTitle>
        <CardDescription>
          Configura un nuevo rol para el sistema y asígnale los permisos base.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4">
              <Field>
                <FieldLabel htmlFor="nombre">Nombre del Rol</FieldLabel>
                <Input id="nombre" name="nombre" placeholder="ej. SUPERADMIN" maxLength={50} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="descripcion">Descripción (Opcional)</FieldLabel>
                <Input id="descripcion" name="descripcion" placeholder="Descripción detallada del rol" maxLength={255} />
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
            <div className="flex justify-end gap-4 mt-4">
              <Button type="button" variant="outline" onClick={() => navigate(-1)} disabled={isLoading}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar Rol
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
