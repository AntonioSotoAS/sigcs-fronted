import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import { Loader2 } from "lucide-react"

interface LoginFormProps extends React.ComponentProps<"form"> {
  isLoading?: boolean;
}

export function LoginForm({
  className,
  isLoading,
  ...props
}: LoginFormProps) {
  return (
    <form className={cn("flex flex-col gap-6", className)} {...props}>
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">Iniciar sesión en tu cuenta</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Ingresa tu usuario institucional para acceder al sistema
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor="username">Nombre de Usuario</FieldLabel>
          <Input id="username" name="username" type="text" placeholder="Ej. admin o jperez" required autoFocus />
        </Field>
        <Field>
          <div className="flex items-center">
            <FieldLabel htmlFor="password">Contraseña</FieldLabel>
          </div>
          <Input id="password" name="password" type="password" required placeholder="*******" />
        </Field>
        <Field>
          <Button type="submit" className="w-full bg-red-700 hover:bg-red-800 text-white font-semibold" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Iniciar Sesión
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}
