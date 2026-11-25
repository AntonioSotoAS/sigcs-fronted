import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface PageHeaderProps {
  title: ReactNode
  description?: ReactNode
  /** Ícono de lucide-react (se muestra en el cuadro con degradado de marca) */
  icon?: ReactNode
  /** Chips junto al título */
  badges?: ReactNode
  /** Botones a la derecha */
  actions?: ReactNode
  className?: string
}

/** Cabecera estándar de TODAS las pantallas (estilo IMPULSA 360). */
export function PageHeader({ title, description, icon, badges, actions, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        "mb-7 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-4">
        {icon && (
          <div
            aria-hidden
            className="relative grid size-12 shrink-0 place-items-center rounded-[14px] bg-brand-gradient text-white shadow-[0_10px_22px_-10px_rgba(167,17,0,.75)] [&_svg]:size-6 after:absolute after:-right-[3px] after:-bottom-[3px] after:size-3.5 after:rounded-full after:border-[3px] after:border-brand-surface after:bg-brand-gold after:content-['']"
          >
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[1.35rem] leading-tight font-extrabold tracking-[-0.025em] text-brand-ink md:text-[1.6rem]">
              {title}
            </h1>
            {badges}
          </div>
          {description && (
            <p className="mt-1 max-w-[720px] text-sm text-brand-slate">{description}</p>
          )}
        </div>
      </div>
      {actions && (
        <div className="flex w-full shrink-0 flex-wrap gap-2 md:w-auto">{actions}</div>
      )}
    </header>
  )
}

export default PageHeader
