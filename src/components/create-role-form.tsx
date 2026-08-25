import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function CreateRoleForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <Card className={cn("w-full max-w-2xl mx-auto", className)} {...props}>
      <CardHeader>
        <CardTitle>Crear Nuevo Rol</CardTitle>
        <CardDescription>
          Configura un nuevo rol para el sistema y asígnale los permisos base.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-6" onSubmit={(e) => e.preventDefault()}>
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4">
              <Field>
                <FieldLabel htmlFor="nombre">Nombre del Rol</FieldLabel>
                <Input id="nombre" placeholder="ej. SUPERADMIN" maxLength={50} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="descripcion">Descripción (Opcional)</FieldLabel>
                <Input id="descripcion" placeholder="Descripción detallada del rol" maxLength={255} />
              </Field>
              <div className="flex items-center space-x-2 pt-2">
                <Checkbox id="activo" defaultChecked />
                <label
                  htmlFor="activo"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Rol Activo
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-4 mt-4">
              <Button type="button" variant="outline">Cancelar</Button>
              <Button type="submit">Guardar Rol</Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
