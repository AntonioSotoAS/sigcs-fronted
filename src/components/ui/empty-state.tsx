import type { ReactNode } from "react"
import { InboxIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface EmptyStateProps {
  title: ReactNode
  /** Frase que diga qué hacer (nunca solo "Sin datos") */
  description?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  className?: string
}

export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <div className="mb-3 grid size-[52px] place-items-center rounded-[14px] bg-[#F1F2F6] text-brand-slate [&_svg]:size-6">
        {icon ?? <InboxIcon />}
      </div>
      <p className="font-bold text-brand-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-brand-slate">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export default EmptyState
