import { useState } from "react";
import type React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useGetRolesQuery } from "@/modules/rol/api/rolApi";
import { useCreateUsuarioMutation } from "@/modules/usuario/api/usuarioApi";
import { AreaCombobox } from "@/components/area-combobox";
import { useNavigate } from "react-router-dom";
import { Camera, Loader2, Trash2, User } from "lucide-react";
import toast from "react-hot-toast";

export function CreateUsuarioForm({ className, ...props }: React.ComponentProps<"div">) {
  const navigate = useNavigate();
  const { data: roles = [], isLoading: isLoadingRoles } = useGetRolesQuery();
  const [createUsuario, { isLoading: isCreating }] = useCreateUsuarioMutation();
  const isUploadingMedia = false;

  const [rolId, setRolId] = useState<string>("4"); // 4: Usuario por defecto
  const [areaId, setAreaId] = useState<number | undefined>();
  const [activo, setActivo] = useState(true);

  // Estado para la foto de perfil
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);

  const isLoading = isCreating || isUploadingMedia;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    setFotoFile(null);
    setFotoPreview(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const dni = formData.get("dni") as string;
    const username = formData.get("username") as string;
    const nombres = (formData.get("nombres") as string || "").toUpperCase().trim();
    const apellidoPaterno = (formData.get("apellidoPaterno") as string || "").toUpperCase().trim();
    const apellidoMaterno = (formData.get("apellidoMaterno") as string || "").toUpperCase().trim();
    const correoInstitucional = formData.get("correoInstitucional") as string;
    const telefono = formData.get("telefono") as string;
    const escalafon = ((formData.get("escalafon") as string) || "").trim();
    const dependencia = ((formData.get("dependencia") as string) || "").trim();
    const cargo = ((formData.get("cargo") as string) || "").trim();
    const password = formData.get("password") as string;

    if (!dni || dni.length !== 8) {
      toast.error("El DNI debe tener 8 dígitos válidos");
      return;
    }

    if (!username || !username.trim()) {
      toast.error("El nombre de usuario (Username) es obligatorio (*)");
      return;
    }

    if (!rolId) {
      toast.error("Por favor selecciona un rol");
      return;
    }

    try {
      let uploadedFotoUrl = "";



      await createUsuario({
        dni,
        username,
        nombres,
        apellidoPaterno,
        apellidoMaterno,
        correoInstitucional,
        telefono,
        escalafon: escalafon || undefined,
        dependencia: dependencia || undefined,
        cargo: cargo || undefined,
        password,
        fotoUrl: uploadedFotoUrl || undefined,
        rolId: parseInt(rolId, 10),
        areaId: areaId ?? null,
        activo
      }).unwrap();

      toast.success("Usuario creado exitosamente");
      navigate("/inicio/usuarios");
    } catch (error: any) {
      console.error("Error al crear usuario:", error);
      const errorMessage = error?.data?.message || "Hubo un error al crear el usuario";
      toast.error(errorMessage, { id: "upload-foto" });
    }
  };

  return (
    <Card className={cn("w-full max-w-4xl mx-auto shadow-xs", className)} {...props}>
      <CardHeader>
        <CardTitle>Crear nuevo usuario</CardTitle>
        <CardDescription>
          Ingresa los datos personales y asigna su rol global. Los accesos por gestión se configuran en Accesos por gestión.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
          <p className="text-sm text-muted-foreground">La carga de nuevas fotos requiere un endpoint propio de usuario. Los datos personales y roles se guardan normalmente.</p>
          <FieldGroup>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="dni">DNI <span className="text-destructive">*</span></FieldLabel>
                <Input id="dni" name="dni" placeholder="DNI de 8 dígitos" maxLength={8} required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="username">Nombre de usuario (Username) <span className="text-destructive">*</span></FieldLabel>
                <Input id="username" name="username" placeholder="Ej. jperez" required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="correoInstitucional">Correo institucional <span className="text-destructive">*</span></FieldLabel>
                <Input id="correoInstitucional" name="correoInstitucional" type="email" placeholder="correo@institucion.gob.pe" required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="nombres">Nombres <span className="text-destructive">*</span></FieldLabel>
                <Input id="nombres" name="nombres" placeholder="NOMBRES COMPLETOS" className="" required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="apellidoPaterno">Apellido paterno <span className="text-destructive">*</span></FieldLabel>
                <Input id="apellidoPaterno" name="apellidoPaterno" placeholder="APELLIDO PATERNO" className="" required disabled={isLoading} />
              </Field>
              <Field>
                <FieldLabel htmlFor="apellidoMaterno">Apellido materno <span className="text-destructive">*</span></FieldLabel>
                <Input id="apellidoMaterno" name="apellidoMaterno" placeholder="APELLIDO MATERNO" className="" required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="telefono">Teléfono</FieldLabel>
                <Input id="telefono" name="telefono" placeholder="Número de contacto" disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="cargo">Cargo</FieldLabel>
                <Input id="cargo" name="cargo" maxLength={150} placeholder="Ej. Asistente judicial" disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="dependencia">Dependencia</FieldLabel>
                <Input id="dependencia" name="dependencia" maxLength={150} placeholder="Oficina o dependencia donde labora" disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="escalafon">Escalafón</FieldLabel>
                <Input id="escalafon" name="escalafon" maxLength={50} placeholder="Código de escalafón" disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="password">Contraseña provisional <span className="text-destructive">*</span></FieldLabel>
                <Input id="password" name="password" type="password" required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="rol">Rol asignado <span className="text-destructive">*</span></FieldLabel>
                <Select value={rolId} onValueChange={(v) => v != null && setRolId(v)} disabled={isLoadingRoles || isLoading}>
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
                <AreaCombobox value={areaId} onChange={setAreaId} disabled={isLoading} />
              </Field>

              <div className="flex items-center space-x-2 pt-2 md:col-span-2">
                <Checkbox
                  id="activo"
                  checked={activo}
                  onCheckedChange={(checked) => setActivo(checked as boolean)}
                  disabled={isLoading}
                />
                <label
                  htmlFor="activo"
                  className="text-sm font-medium leading-none cursor-pointer"
                >
                  Usuario Activo
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-4 mt-4">
              <Button type="button" variant="outline" onClick={() => navigate(-1)} disabled={isLoading}>
                Cancelar
              </Button>
              <Button type="submit" className=" font-semibold" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar usuario
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
