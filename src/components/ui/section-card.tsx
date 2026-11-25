import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface SectionCardProps {
  title?: ReactNode
  description?: ReactNode
  action?: ReactNode
  /** Sin padding interno (para tablas) y con borde bajo el título */
  flush?: boolean
  className?: string
  children: ReactNode
}

/** Bloque con título, descripción opcional y acción a la derecha. */
export function SectionCard({ title, description, action, flush, className, children }: SectionCardProps) {
  const hasHeader = title || description || action
  return (
    <section
      className={cn(
        "overflow-hidden rounded-[14px] border border-border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]",
        className
      )}
    >
      {hasHeader && (
        <div
          className={cn(
            "flex flex-wrap items-start justify-between gap-3 px-5 pt-5",
            flush ? "border-b border-border pb-4" : "pb-1"
          )}
        >
          <div className="min-w-0">
            {title && <h2 className="text-[1.02rem] font-bold tracking-[-0.01em] text-brand-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-brand-slate">{description}</p>}
          </div>
          {action && <div className="flex shrink-0 gap-2">{action}</div>}
        </div>
      )}
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  )
}

export default SectionCard
