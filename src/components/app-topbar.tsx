import type { ReactNode } from "react"
import { NotificacionesPopover } from "@/components/notificaciones-popover"
import { NavUser } from "@/components/nav-user"
import { cn } from "@/lib/utils"

/**
 * Barra superior (64px) común a todas las pantallas:
 * izquierda = contenido de la pantalla (botón de menú + breadcrumb),
 * derecha = notificaciones + menú de usuario.
 */
export function AppTopbar({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-white/85 px-4 backdrop-blur-[10px] backdrop-saturate-[1.4] md:px-6 print:hidden",
        "[&_[data-slot=breadcrumb-page]]:font-semibold [&_[data-slot=breadcrumb-page]]:text-brand-ink",
        className
      )}
    >
      <div className="flex min-w-0 flex-1 items-center justify-between gap-2">{children}</div>
      <div className="flex shrink-0 items-center gap-2">
        <NotificacionesPopover />
        <NavUser />
      </div>
    </header>
  )
}
