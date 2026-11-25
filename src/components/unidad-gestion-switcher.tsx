import { Link } from "react-router-dom"
import { useState } from "react"
import { Building2Icon, ArrowLeftRightIcon } from "lucide-react"
import { type UnidadGestion } from "@/modules/unidad-gestion/types"
import { sentenceCase } from "@/lib/texto"

/** Marca del sistema + unidad de gestión activa (cabecera del menú lateral). */
export function UnidadGestionSwitcher() {
  const [activeUnidad] = useState<UnidadGestion | null>(() => {
    try {
      const raw = localStorage.getItem("active_unidad_gestion")
      return raw ? (JSON.parse(raw) as UnidadGestion) : null
    } catch {
      return null
    }
  })

  return (
    <div className="flex flex-col gap-3 px-4 pt-5 pb-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-2">
      {/* Marca */}
      <div className="flex items-center gap-3">
        <div className="grid size-[38px] shrink-0 place-items-center rounded-[11px] bg-white shadow-[0_6px_16px_-6px_rgba(0,0,0,.45)]">
          <img src="/favicon.png" alt="" className="size-7" />
        </div>
        <div className="min-w-0 group-data-[collapsible=icon]:hidden">
          <p className="text-[1.15rem] leading-tight font-extrabold tracking-[-0.03em] text-white">
            SIG<span className="text-brand-gold">CS</span>
          </p>
          <p className="truncate text-[0.72rem] text-white/60">Sistema de gestión de calidad</p>
        </div>
      </div>

      {/* Unidad de gestión activa */}
      <div className="flex items-center gap-2.5 rounded-[10px] border border-white/10 bg-white/6 p-2 group-data-[collapsible=icon]:hidden">
        <div className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-white/10 text-brand-gold">
          <Building2Icon className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.8rem] font-semibold text-white" title={activeUnidad?.nombre}>
            {activeUnidad?.nombre ? sentenceCase(activeUnidad.nombre) : "Sin unidad activa"}
          </p>
          <p className="truncate font-mono text-[0.68rem] text-white/50">{activeUnidad?.codigo || "—"}</p>
        </div>
        <Link
          to="/seleccionar-unidad"
          aria-label="Cambiar unidad de gestión"
          title="Cambiar unidad de gestión"
          className="grid size-7 shrink-0 place-items-center rounded-[8px] text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-brand-gold/60 focus-visible:outline-none"
        >
          <ArrowLeftRightIcon className="size-3.5" />
        </Link>
      </div>
    </div>
  )
}
