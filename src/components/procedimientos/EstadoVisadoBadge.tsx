import { BadgeCheckIcon, ClockIcon, MessageSquareWarningIcon } from "lucide-react"
import type { FormatoHistorico } from "@/modules/formato/api/formatoApi"
import { cn } from "@/lib/utils"
import { fechaHora } from "@/lib/fecha-hora"


/** Estado de visado de un indicador por el Coordinador del SGC. */
export function EstadoVisadoBadge({ h, detalle = false }: { h: FormatoHistorico; detalle?: boolean }) {
  const estado = h.estadoVisado ?? "PENDIENTE"
  const base = "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
  if (estado === "VISADO") {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <span className={cn(base, "border-green-300 bg-green-50 text-green-800")}><BadgeCheckIcon className="h-3 w-3" />Visado</span>
        {detalle && h.visadoPor && <span className="text-[11px] text-green-800">por {h.visadoPor.nombre} · {fechaHora(h.visadoAt)}</span>}
      </span>
    )
  }
  if (estado === "OBSERVADO") {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <span className={cn(base, "border-red-300 bg-red-50 text-red-700")}><MessageSquareWarningIcon className="h-3 w-3" />Observado</span>
        {detalle && h.visadoPor && <span className="text-[11px] text-red-700">por {h.visadoPor.nombre} · {fechaHora(h.visadoAt)}</span>}
      </span>
    )
  }
  return <span className={cn(base, "border-amber-300 bg-amber-50 text-amber-800")}><ClockIcon className="h-3 w-3" />Pendiente de visado</span>
}
