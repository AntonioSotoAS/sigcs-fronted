import { useState } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { EyeIcon, EyeOffIcon, LoaderCircleIcon, LockIcon, UserIcon } from "lucide-react"

interface LoginFormProps extends React.ComponentProps<"form"> {
  isLoading?: boolean;
}

export function LoginForm({
  className,
  isLoading,
  ...props
}: LoginFormProps) {
  const [verPassword, setVerPassword] = useState(false)

  return (
    <form className={cn("flex flex-col gap-6", className)} {...props}>
      <div>
        <h1 className="text-[2.2rem] leading-tight font-extrabold tracking-[-0.035em] text-brand-ink">Inicia sesión</h1>
        <p className="mt-1.5 text-sm text-brand-slate">Ingresa con tu usuario institucional para acceder al sistema.</p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="username" className="text-[0.84rem] font-[650] text-brand-ink">Usuario</label>
          <div className="relative">
            <UserIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-brand-slate" />
            <Input id="username" name="username" type="text" autoComplete="username" placeholder="Ej. jperez" required autoFocus className="h-11 pl-9" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-[0.84rem] font-[650] text-brand-ink">Contraseña</label>
          <div className="relative">
            <LockIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-brand-slate" />
            <Input id="password" name="password" type={verPassword ? "text" : "password"} autoComplete="current-password" required placeholder="Tu contraseña" className="h-11 pr-11 pl-9" />
            <button
              type="button"
              onClick={() => setVerPassword((v) => !v)}
              aria-label={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-[8px] text-brand-slate hover:bg-[#F1F2F6] hover:text-brand-ink focus-visible:ring-3 focus-visible:ring-[rgb(167_17_0/0.25)] focus-visible:outline-none"
            >
              {verPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
            </button>
          </div>
        </div>
      </div>

      <Button type="submit" size="lg" className="h-11 w-full text-[0.95rem]" disabled={isLoading}>
        {isLoading && <LoaderCircleIcon className="mr-1 h-4 w-4 animate-spin" />}
        {isLoading ? "Ingresando…" : "Iniciar sesión"}
      </Button>
    </form>
  )
}
