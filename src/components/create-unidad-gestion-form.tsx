import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useNavigate } from "react-router-dom"

export function CreateUnidadGestionForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const navigate = useNavigate();

  return (
    <Card className={cn("w-full max-w-2xl mx-auto", className)} {...props}>
      <CardHeader>
        <CardTitle>Crear Nueva Unidad de Gestión</CardTitle>
        <CardDescription>
          Configura una nueva unidad de gestión para el sistema.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); navigate('/dashboard/unidades-gestion'); }}>
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4">
              <Field>
                <FieldLabel htmlFor="nombre">Nombre de la Unidad</FieldLabel>
                <Input id="nombre" placeholder="ej. UG Noroeste" maxLength={50} required />
              </Field>
              <Field>
                <FieldLabel htmlFor="descripcion">Descripción (Opcional)</FieldLabel>
                <Input id="descripcion" placeholder="Descripción detallada de la unidad" maxLength={255} />
              </Field>
              <div className="flex items-center space-x-2 pt-2">
                <Checkbox id="activo" defaultChecked />
                <label
                  htmlFor="activo"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Unidad Activa
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-4 mt-4">
              <Button type="button" variant="outline" onClick={() => navigate('/dashboard/unidades-gestion')}>Cancelar</Button>
              <Button type="submit">Guardar Unidad</Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
