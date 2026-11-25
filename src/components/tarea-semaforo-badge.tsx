import { Badge } from "@/components/ui/badge"
import { CheckCircle2, Clock, AlertTriangle } from "lucide-react"

interface TareaSemaforoBadgeProps {
  estado?: string
  fechaLimite?: string | Date
  pathEvidencias?: string[]
}

export function TareaSemaforoBadge({ estado, fechaLimite, pathEvidencias }: TareaSemaforoBadgeProps) {
  const isCompletado = estado === "COMPLETADO" || (pathEvidencias && pathEvidencias.length > 0)

  if (isCompletado) {
    return (
      <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] gap-1 px-2.5 py-0.5 shadow-2xs">
        <CheckCircle2 className="h-3 w-3" />
        🟢 Completado
      </Badge>
    )
  }

  if (!fechaLimite) {
    return (
      <Badge variant="outline" className="text-slate-600 border-slate-300 font-medium text-[11px] gap-1 px-2 py-0.5">
        <Clock className="h-3 w-3" />
        Pendiente
      </Badge>
    )
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const limitDate = new Date(fechaLimite)
  limitDate.setHours(0, 0, 0, 0)

  const diffTime = limitDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    return (
      <Badge className="bg-red-600 hover:bg-brand-red text-white font-bold text-[11px] gap-1 px-2.5 py-0.5 shadow-2xs animate-pulse">
        <AlertTriangle className="h-3 w-3" />
        🔴 Vencido ({Math.abs(diffDays)}d)
      </Badge>
    )
  }

  if (diffDays <= 3) {
    return (
      <Badge className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] gap-1 px-2.5 py-0.5 shadow-2xs">
        <Clock className="h-3 w-3" />
        🟡 Por Vencer ({diffDays === 0 ? "Hoy" : `${diffDays}d`})
      </Badge>
    )
  }

  return (
    <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 font-semibold text-[11px] gap-1 px-2 py-0.5">
      <Clock className="h-3 w-3" />
      🟢 En tiempo ({diffDays}d)
    </Badge>
  )
}
