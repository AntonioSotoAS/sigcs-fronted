import type { ReactNode } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { kpiColors } from "@/lib/texto"


interface StatCardProps {
  title: string
  value: ReactNode
  icon: ReactNode
  color?: string
  subtitle?: ReactNode
  loading?: boolean
}

/** Indicador / KPI con número grande e ícono en cuadro de color. */
export function StatCard({ title, value, icon, color = kpiColors.marca, subtitle, loading }: StatCardProps) {
  return (
    <div className="relative h-full overflow-hidden rounded-[14px] border border-border bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.04)]">
      <div
        aria-hidden
        className="absolute -top-7 -right-7 size-24 rounded-full"
        style={{ backgroundColor: `${color}14` }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-brand-slate">{title}</p>
          <div className="mt-1.5 text-[2rem] leading-[1.15] font-extrabold tracking-[-0.03em] text-brand-ink">
            {loading ? <Skeleton className="h-9 w-14" /> : value}
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-brand-slate">{subtitle}</p>}
        </div>
        <div
          className="grid size-11 shrink-0 place-items-center rounded-[12px] text-white [&_svg]:size-5"
          style={{ backgroundColor: color, boxShadow: `0 8px 18px -8px ${color}cc` }}
        >
          {icon}
        </div>
      </div>
    </div>
  )
}

export default StatCard
