import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, Camera, Trash2, User } from "lucide-react"
import { useUpdateUsuarioMutation, useGetUsuarioQuery } from "@/modules/usuario/api/usuarioApi"
import { useUploadMediaMutation } from "@/modules/media/api/mediaApi"
import { useGetRolesQuery } from "@/modules/rol/api/rolApi"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AreaCombobox } from "@/components/area-combobox"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
  const [uploadMedia, { isLoading: isUploading }] = useUploadMediaMutation();
  const { data: roles = [], isLoading: isLoadingRoles } = useGetRolesQuery();

  const isLoading = isUpdating || isUploading;

  const [activo, setActivo] = useState(true);
  const [rolId, setRolId] = useState<string>("");
  const [areaId, setAreaId] = useState<number | undefined>();

  // Foto de perfil
  const [fotoUrl, setFotoUrl] = useState<string>("");
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);

  const getFullFileUrl = (path: string) => {
    if (!path) return ""
    if (path.startsWith("http://") || path.startsWith("https://")) return path
    let envUrl = import.meta.env.VITE_API_URL
    if (!envUrl) {
      const protocol = window.location.protocol
      const hostname = window.location.hostname
      envUrl = `${protocol}//${hostname}:3000`
    }
    const baseUrl = envUrl.replace(/\/api\/?$/, "").replace(/\/+$/, "")
    const cleanPath = path.startsWith("/") ? path : `/${path}`
    return `${baseUrl}${cleanPath}`
  }

  useEffect(() => {
    if (usuario) {
      setActivo(usuario.activo);
      setRolId(usuario.rol?.id?.toString() || "");
      if (usuario.area?.id) setAreaId(usuario.area.id);
      setFotoUrl(usuario.fotoUrl || "");
    }
  }, [usuario]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("Por favor selecciona una imagen válida (.jpg, .png, .webp)");
        return;
      }
      setFotoFile(file);
      setFotoPreview(URL.createObjectURL(file));
    }
  };

  const handleRemovePhoto = () => {
    setFotoFile(null);
    if (fotoPreview) {
      URL.revokeObjectURL(fotoPreview);
      setFotoPreview(null);
    }
    setFotoUrl("");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const dni = formData.get("dni") as string;
    const username = (formData.get("username") as string)?.trim();
    const nombres = formData.get("nombres") as string;
    const apellidoPaterno = formData.get("apellidoPaterno") as string;
    const apellidoMaterno = formData.get("apellidoMaterno") as string;
    const correoInstitucional = formData.get("correoInstitucional") as string;
    const telefono = formData.get("telefono") as string;

    if (!username) {
      toast.error("El nombre de usuario (Username) es obligatorio (*)");
      return;
    }

    if (!rolId) {
      toast.error("Por favor selecciona un rol");
      return;
    }

    try {
      let finalFotoUrl = fotoUrl;

      if (fotoFile) {
        toast.loading("Subiendo foto de perfil...", { id: "upload-foto-edit" });
        const ext = fotoFile.name.split('.').pop() || 'jpg';
        const fileNameWithDni = `perfil-${dni}.${ext}`;
        const renamedFotoFile = new File([fotoFile], fileNameWithDni, { type: fotoFile.type });

        const mediaRes = await uploadMedia({
          file: renamedFotoFile,
          targetPath: "usuarios/fotos"
        }).unwrap();
        finalFotoUrl = mediaRes.url;
        toast.success("Foto de perfil subida con éxito", { id: "upload-foto-edit" });
      }

      const updateData: any = {
        dni,
        username,
        nombres, apellidoPaterno, apellidoMaterno,
        correoInstitucional, telefono,
        fotoUrl: finalFotoUrl || undefined,
        rolId: parseInt(rolId, 10), areaId: areaId ?? null, activo
      };
      await updateUsuario({ id: usuarioId, data: updateData }).unwrap();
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

  const currentDisplayPhoto = fotoPreview || (fotoUrl ? getFullFileUrl(fotoUrl) : "");

  return (
    <Card className={cn("w-full max-w-4xl mx-auto shadow-xs", className)} {...props}>
      <CardHeader>
        <CardTitle>Editar Usuario</CardTitle>
        <CardDescription>
          Modifica los datos personales, su foto de perfil o el rol asignado.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
          {/* SECCIÓN DE FOTO DE PERFIL */}
          <div className="flex flex-col sm:flex-row items-center gap-6 p-4 border rounded-xl bg-muted/20">
            <div className="relative group shrink-0">
              <Avatar className="h-24 w-24 border-2 border-red-700/30 shadow-sm">
                <AvatarImage src={currentDisplayPhoto} alt="Foto de Perfil" className="object-cover" />
                <AvatarFallback className="bg-red-50 text-red-700 font-bold text-xl">
                  <User className="h-10 w-10 text-red-700/60" />
                </AvatarFallback>
              </Avatar>

              <label className="absolute bottom-0 right-0 p-1.5 bg-red-700 hover:bg-red-800 text-white rounded-full cursor-pointer shadow-md transition-transform hover:scale-105">
                <Camera className="h-4 w-4" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                  disabled={isLoading}
                />
              </label>
            </div>

            <div className="space-y-1 text-center sm:text-left flex-1">
              <h4 className="text-sm font-bold text-foreground">Foto de Perfil</h4>
              <p className="text-xs text-muted-foreground">
                Cambia o actualiza la foto del usuario (.jpg, .png, .webp). El archivo se guardará nombrado con su DNI.
              </p>
              {(fotoFile || fotoUrl) && (
                <div className="flex items-center gap-2 pt-1 justify-center sm:justify-start">
                  <span className="text-xs font-semibold text-emerald-600 truncate max-w-[200px]">
                    {fotoFile ? `✓ ${fotoFile.name}` : "✓ Foto registrada"}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={handleRemovePhoto}
                    className="text-muted-foreground hover:text-destructive h-6 w-6"
                    title="Quitar foto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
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
                <FieldLabel htmlFor="correoInstitucional">Correo Institucional</FieldLabel>
                <Input id="correoInstitucional" name="correoInstitucional" defaultValue={usuario.correoInstitucional} type="email" placeholder="correo@institucion.gob.pe" required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="nombres">Nombres</FieldLabel>
                <Input id="nombres" name="nombres" defaultValue={usuario.nombres} placeholder="Nombres completos" required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="apellidoPaterno">Apellido Paterno</FieldLabel>
                <Input id="apellidoPaterno" name="apellidoPaterno" defaultValue={usuario.apellidoPaterno} required disabled={isLoading} />
              </Field>
              <Field>
                <FieldLabel htmlFor="apellidoMaterno">Apellido Materno</FieldLabel>
                <Input id="apellidoMaterno" name="apellidoMaterno" defaultValue={usuario.apellidoMaterno} required disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="telefono">Teléfono</FieldLabel>
                <Input id="telefono" name="telefono" defaultValue={usuario.telefono} placeholder="Número de contacto" disabled={isLoading} />
              </Field>

              <Field>
                <FieldLabel htmlFor="rol">Rol Asignado</FieldLabel>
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
              <Button type="submit" className="bg-red-700 hover:bg-red-800 text-white font-semibold" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar Cambios
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
