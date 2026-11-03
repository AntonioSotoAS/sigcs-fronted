import {Link} from 'react-router-dom';
import { useState, useEffect } from "react"
import { Building2, Landmark } from "lucide-react"
import { type UnidadGestion } from "@/modules/unidad-gestion/types"

export function UnidadGestionSwitcher() {
  const [activeUnidad, setActiveUnidad] = useState<UnidadGestion | null>(null)

  useEffect(() => {
    const raw = localStorage.getItem("active_unidad_gestion")
    if (raw) {
      try {
        setActiveUnidad(JSON.parse(raw))
      } catch {
        setActiveUnidad(null)
      }
    }
  }, [])

  return (
    <div className="flex flex-col gap-3 px-1 py-1">
      {/* BRANDING LOGO PRINCIPAL */}
      <div className="flex items-center gap-3 px-2 py-1">
        <div className="p-2 rounded-xl bg-red-600 text-white shadow-2xs shrink-0">
          <Landmark className="h-5 w-5" />
        </div>
        <span className="text-xl font-extrabold tracking-tight text-foreground">
          SIGCS
        </span>
      </div>

      <Link to="/seleccionar-unidad" className="text-xs underline px-2">Cambiar gestión</Link>
      {/* UNIDAD DE GESTIÓN ACTIVA FIJA (NO SELECCIONABLE) */}
      <div className="flex items-center gap-3 p-2.5 rounded-xl border bg-card shadow-2xs">
        <div className="p-2 rounded-lg bg-red-700 text-white shrink-0">
          <Building2 className="h-4 w-4" />
        </div>
        <div className="min-w-0 pr-1">
          <p className="text-xs font-bold text-foreground truncate uppercase" title={activeUnidad?.nombre}>
            {activeUnidad?.nombre || "Sin Unidad Activa"}
          </p>
          <p className="text-[10px] text-muted-foreground font-mono truncate">
            {activeUnidad?.codigo || "—"}
          </p>
        </div>
      </div>
    </div>
  )
}
