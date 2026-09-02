import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function CreateUserForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <Card className={cn("w-full max-w-2xl mx-auto", className)} {...props}>
      <CardHeader>
        <CardTitle>Crear Nuevo Usuario</CardTitle>
        <CardDescription>
          Ingresa los datos del nuevo usuario para registrarlo en el sistema.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-6" onSubmit={(e) => e.preventDefault()}>
          <FieldGroup>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="dni">DNI</FieldLabel>
                <Input id="dni" placeholder="12345678" maxLength={8} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="correoInstitucional">Correo Institucional</FieldLabel>
                <Input id="correoInstitucional" type="email" placeholder="usuario@institucion.gob.pe" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="nombres">Nombres</FieldLabel>
                <Input id="nombres" placeholder="NOMBRES COMPLETOS" className="uppercase" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="apellidoPaterno">Apellido Paterno</FieldLabel>
                <Input id="apellidoPaterno" placeholder="APELLIDO PATERNO" className="uppercase" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="apellidoMaterno">Apellido Materno</FieldLabel>
                <Input id="apellidoMaterno" placeholder="APELLIDO MATERNO" className="uppercase" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="telefono">Teléfono (Opcional)</FieldLabel>
                <Input id="telefono" placeholder="987654321" />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">Contraseña</FieldLabel>
                <Input id="password" type="password" required minLength={8} />
              </Field>
              <Field>
                <FieldLabel htmlFor="rolId">Rol</FieldLabel>
                <Select
                  defaultValue="4"
                  items={[
                    { label: "Superadmin", value: "1" },
                    { label: "Admin", value: "2" },
                    { label: "Auditor", value: "3" },
                    { label: "Usuario", value: "4" },
                  ]}
                >
                  <SelectTrigger id="rolId">
                    <SelectValue placeholder="Seleccionar Rol" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="1">Superadmin</SelectItem>
                      <SelectItem value="2">Admin</SelectItem>
                      <SelectItem value="3">Auditor</SelectItem>
                      <SelectItem value="4">Usuario</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="flex justify-end gap-4 mt-4">
              <Button type="button" variant="outline">Cancelar</Button>
              <Button type="submit">Guardar Usuario</Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
