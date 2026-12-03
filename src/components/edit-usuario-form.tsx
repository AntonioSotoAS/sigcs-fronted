import { useState, useEffect, useRef } from "react";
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
import { useGetUsuarioQuery, useUpdateUsuarioMutation, useSubirFotoUsuarioMutation, useEliminarFotoUsuarioMutation } from "@/modules/usuario/api/usuarioApi";
import { useFotoUsuario } from "@/modules/usuario/useFotoUsuario";
import { AreaCombobox } from "@/components/area-combobox";
import { useNavigate, useParams } from "react-router-dom";
import { Camera, Loader2, Trash2, User } from "lucide-react";
import toast from "react-hot-toast";

interface EditUsuarioFormProps extends React.ComponentProps<"div"> {
  usuarioId?: number;
}

export function EditUsuarioForm({ usuarioId: propUsuarioId, className, ...props }: EditUsuarioFormProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const usuarioId = propUsuarioId || (id ? parseInt(id, 10) : 0);

  const { data: usuario, isLoading: isFetching, isError } = useGetUsuarioQuery(usuarioId, {
    skip: !usuarioId,
  });

  const { data: roles = [], isLoading: isLoadingRoles } = useGetRolesQuery();
  const [updateUsuario, { isLoading: isUpdating }] = useUpdateUsuarioMutation();
  const [subirFoto, { isLoading: isUploadingMedia }] = useSubirFotoUsuarioMutation();
  const [eliminarFoto, { isLoading: isDeletingFoto }] = useEliminarFotoUsuarioMutation();
  const fotoInputRef = useRef<HTMLInputElement>(null);

  const [rolId, setRolId] = useState<string>("");
  const [areaId, setAreaId] = useState<number | undefined>();
  const [activo, setActivo] = useState(true);

  // Foto state
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const fotoServidor = useFotoUsuario(usuario?.id, fotoUrl);

  useEffect(() => {
    if (usuario) {
      setRolId(usuario.rol?.id ? usuario.rol.id.toString() : "");
      setAreaId(usuario.area?.id || undefined);
      setActivo(usuario.activo ?? true);
      setFotoUrl(usuario.fotoUrl || null);
    }
  }, [usuario]);

  const isLoading = isUpdating || isUploadingMedia || isDeletingFoto;

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !usuario) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("La foto debe ser JPG, PNG o WEBP");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast.error("La foto no puede superar los 3 MB");
      return;
    }
    const preview = URL.createObjectURL(file);
    setFotoPreview(preview);
    try {
      const r = await subirFoto({ id: usuario.id, file }).unwrap();
      setFotoUrl(r.fotoUrl);
      toast.success("Foto actualizada");
    } catch (error: any) {
      setFotoPreview(null);
      toast.error(error?.data?.message || "No se pudo subir la foto");
    }
  };

  const handleRemovePhoto = async () => {
    if (!usuario) return;
    try {
      await eliminarFoto(usuario.id).unwrap();
      setFotoPreview(null);
      setFotoUrl(null);
      toast.success("Foto eliminada");
    } catch (error: any) {
      toast.error(error?.data?.message || "No se pudo eliminar la foto");
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!usuario) return;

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

    if (!dni || dni.length !== 8) {
      toast.error("El DNI debe tener 8 dígitos válidos");
      return;
    }

    if (!username || !username.trim()) {
      toast.error("El nombre de usuario (Username) es obligatorio (*)");
      return;
    }

    try {
      await updateUsuario({
        id: usuario.id,
        data: {
          dni,
          username,
          nombres,
          apellidoPaterno,
          apellidoMaterno,
          correoInstitucional,
          telefono,
          escalafon,
          dependencia,
          cargo,
          rolId: rolId ? parseInt(rolId, 10) : undefined,
          areaId: areaId ?? null,
          activo,
        }
      }).unwrap();

      toast.success("Usuario actualizado exitosamente");
      navigate("/inicio/usuarios");
    } catch (error: any) {
      console.error("Error al actualizar usuario:", error);
      const errorMessage = error?.data?.message || "Hubo un error al actualizar el usuario";
      toast.error(errorMessage, { id: "upload-foto-edit" });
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

  const currentDisplayPhoto = fotoPreview || fotoServidor || "";
  const iniciales = `${usuario.nombres?.[0] ?? ""}${usuario.apellidoPaterno?.[0] ?? ""}`.toUpperCase() || "US";

  return (
    <Card className={cn("w-full max-w-4xl mx-auto shadow-xs", className)} {...props}>
      <CardHeader>
        <CardTitle>Editar usuario</CardTitle>
        <CardDescription>
          Modifica los datos personales y el rol global asignado.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border p-4">
            <div className="relative">
              <Avatar className="h-24 w-24 border-2 border-brand-red/30 shadow-sm">
                {currentDisplayPhoto && <AvatarImage src={currentDisplayPhoto} alt="Foto de perfil" className="object-cover" />}
                <AvatarFallback className="bg-red-100 text-brand-red font-bold text-2xl">
                  {iniciales || <User className="h-8 w-8" />}
                </AvatarFallback>
              </Avatar>
              {(isUploadingMedia || isDeletingFoto) && (
                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
                  <Loader2 className="h-6 w-6 animate-spin text-white" />
                </div>
              )}
            </div>
            <div className="flex flex-col items-center sm:items-start gap-2">
              <p className="text-sm font-medium">Foto de perfil</p>
              <p className="text-xs text-muted-foreground">JPG, PNG o WEBP · máximo 3 MB. Se guarda al instante.</p>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" className="gap-2" disabled={isLoading} onClick={() => fotoInputRef.current?.click()}>
                  <Camera className="h-4 w-4" />
                  {currentDisplayPhoto ? "Cambiar foto" : "Subir foto"}
                </Button>
                {(fotoUrl || fotoPreview) && (
                  <Button type="button" variant="ghost" size="sm" className="gap-2 text-destructive hover:text-destructive" disabled={isLoading} onClick={handleRemovePhoto}>
                    <Trash2 className="h-4 w-4" />
                    Quitar
                  </Button>
                )}
              </div>
              <input ref={fotoInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhotoChange} />
            </div>
          </div>
          <FieldGroup>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="dni">DNI</FieldLabel>
                <Input id="dni" name="dni" defaultValue={usuario.dni} placeholder="DNI de 8 dígitos" maxLength={8} required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="username">Nombre de usuario (Username) <span className="text-destructive">*</span></FieldLabel>
                <Input id="username" name="username" defaultValue={usuario.username || ""} placeholder="Ej. jperez" required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="correoInstitucional">Correo institucional</FieldLabel>
                <Input id="correoInstitucional" name="correoInstitucional" defaultValue={usuario.correoInstitucional} type="email" placeholder="correo@institucion.gob.pe" required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="nombres">Nombres</FieldLabel>
                <Input id="nombres" name="nombres" defaultValue={usuario.nombres} placeholder="NOMBRES COMPLETOS" className="" required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="apellidoPaterno">Apellido paterno</FieldLabel>
                <Input id="apellidoPaterno" name="apellidoPaterno" defaultValue={usuario.apellidoPaterno} placeholder="APELLIDO PATERNO" className="" required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="apellidoMaterno">Apellido materno</FieldLabel>
                <Input id="apellidoMaterno" name="apellidoMaterno" defaultValue={usuario.apellidoMaterno} placeholder="APELLIDO MATERNO" className="" required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="telefono">Teléfono</FieldLabel>
                <Input id="telefono" name="telefono" defaultValue={usuario.telefono} placeholder="Número de contacto" disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="cargo">Cargo</FieldLabel>
                <Input id="cargo" name="cargo" maxLength={150} placeholder="Ej. Asistente judicial" disabled={isLoading} defaultValue={usuario.cargo ?? ""} />
              </Field>

              <Field>
                <FieldLabel htmlFor="dependencia">Dependencia</FieldLabel>
                <Input id="dependencia" name="dependencia" maxLength={150} placeholder="Oficina o dependencia donde labora" disabled={isLoading} defaultValue={usuario.dependencia ?? ""} />
              </Field>

              <Field>
                <FieldLabel htmlFor="escalafon">Escalafón</FieldLabel>
                <Input id="escalafon" name="escalafon" maxLength={50} placeholder="Código de escalafón" disabled={isLoading} defaultValue={usuario.escalafon ?? ""} />
              </Field>

              <Field>
                <FieldLabel htmlFor="rol">Rol asignado</FieldLabel>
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
                Guardar cambios
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
