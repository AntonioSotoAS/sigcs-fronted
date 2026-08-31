import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2 } from "lucide-react"
import { useUpdateUsuarioMutation, useGetUsuarioQuery } from "@/modules/usuario/api/usuarioApi"
import { useGetRolesQuery } from "@/modules/rol/api/rolApi"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AreaCombobox } from "@/components/area-combobox"
import toast from "react-hot-toast"

interface EditUsuarioFormProps extends React.ComponentProps<"div"> {
  usuarioId: number;
}

export function EditUsuarioForm({
  usuarioId,
  className,
  ...props
}: EditUsuarioFormProps) {
  const navigate = useNavigate();
  const { data: usuario, isLoading: isFetching, isError } = useGetUsuarioQuery(usuarioId);
  const [updateUsuario, { isLoading: isUpdating }] = useUpdateUsuarioMutation();
  const { data: roles = [], isLoading: isLoadingRoles } = useGetRolesQuery();

  const [activo, setActivo] = useState(true);
  const [rolId, setRolId] = useState<string>("");
  const [areaId, setAreaId] = useState<number | undefined>();

  useEffect(() => {
    if (usuario) {
      setActivo(usuario.activo);
      setRolId(usuario.rol?.id?.toString() || "");
      if (usuario.area?.id) setAreaId(usuario.area.id);
    }
  }, [usuario]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const dni = formData.get("dni") as string;
    const nombres = formData.get("nombres") as string;
    const apellidoPaterno = formData.get("apellidoPaterno") as string;
    const apellidoMaterno = formData.get("apellidoMaterno") as string;
    const correoInstitucional = formData.get("correoInstitucional") as string;
    const telefono = formData.get("telefono") as string;
    if (!rolId) {
      toast.error("Por favor selecciona un rol");
      return;
    }

    try {
      const updateData: any = {
        dni, nombres, apellidoPaterno, apellidoMaterno,
        correoInstitucional, telefono,
        rolId: parseInt(rolId, 10), areaId: areaId ?? null, activo
      };
      await updateUsuario({ id: usuarioId, data: updateData }).unwrap();
      toast.success("Usuario actualizado exitosamente");
      navigate("/inicio/usuarios");
    } catch (error: any) {
      console.error("Error al actualizar usuario:", error);
      const errorMessage = error?.data?.message || "Hubo un error al actualizar el usuario";
      toast.error(errorMessage);
    }
  };

  if (isFetching) {
    return (
      <Card className={cn("w-full max-w-4xl mx-auto flex justify-center items-center h-64", className)} {...props}>
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </Card>
    );
  }

  if (isError || !usuario) {
    return (
      <Card className={cn("w-full max-w-4xl mx-auto flex flex-col justify-center items-center h-64 gap-4", className)} {...props}>
        <p className="text-destructive">Error al cargar la información del usuario.</p>
        <Button variant="outline" onClick={() => navigate("/inicio/usuarios")}>Volver</Button>
      </Card>
    );
  }

  return (
    <Card className={cn("w-full max-w-4xl mx-auto", className)} {...props}>
      <CardHeader>
        <CardTitle>Editar Usuario</CardTitle>
        <CardDescription>
          Modifica los datos personales o el rol del usuario.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
          <FieldGroup>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="dni">DNI</FieldLabel>
                <Input id="dni" name="dni" defaultValue={usuario.dni} placeholder="DNI de 8 dígitos" maxLength={8} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="correoInstitucional">Correo Institucional</FieldLabel>
                <Input id="correoInstitucional" name="correoInstitucional" defaultValue={usuario.correoInstitucional} type="email" placeholder="correo@institucion.gob.pe" required />
              </Field>

              <Field>
                <FieldLabel htmlFor="nombres">Nombres</FieldLabel>
                <Input id="nombres" name="nombres" defaultValue={usuario.nombres} placeholder="Nombres completos" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="telefono">Teléfono</FieldLabel>
                <Input id="telefono" name="telefono" defaultValue={usuario.telefono} placeholder="Número de contacto" />
              </Field>

              <Field>
                <FieldLabel htmlFor="apellidoPaterno">Apellido Paterno</FieldLabel>
                <Input id="apellidoPaterno" name="apellidoPaterno" defaultValue={usuario.apellidoPaterno} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="apellidoMaterno">Apellido Materno</FieldLabel>
                <Input id="apellidoMaterno" name="apellidoMaterno" defaultValue={usuario.apellidoMaterno} required />
              </Field>



              <Field>
                <FieldLabel htmlFor="rol">Rol Asignado</FieldLabel>
                <Select value={rolId} onValueChange={(v) => v != null && setRolId(v)} disabled={isLoadingRoles}>
                  <SelectTrigger id="rol">
                    <SelectValue placeholder="Selecciona un rol">
                      {roles.find(r => r.id.toString() === rolId)?.nombre || "Selecciona un rol"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((rol) => (
                      <SelectItem key={rol.id} value={rol.id.toString()}>
                        {rol.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="area">Área Asignada (Opcional)</FieldLabel>
                <AreaCombobox value={areaId} onChange={setAreaId} disabled={isUpdating} />
              </Field>
              <div className="flex items-center space-x-2 pt-2 md:col-span-2">
                <Checkbox
                  id="activo"
                  checked={activo}
                  onCheckedChange={(checked) => setActivo(checked as boolean)}
                />
                <label
                  htmlFor="activo"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Usuario Activo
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


