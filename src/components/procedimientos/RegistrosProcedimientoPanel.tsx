import { useMemo, useState } from "react"
import { ClipboardListIcon, EyeIcon, LoaderCircleIcon, SearchIcon } from "lucide-react"
import { RegistroSolicitudModal } from "@/components/procedimientos/RegistroSolicitudModal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useGetSolicitudesProcedimientoQuery, type RegistroSolicitudProcedimiento } from "@/modules/solicitud/api/solicitudApi"
import { cn } from "@/lib/utils"

const p2 = (n: number) => String(n).padStart(2, "0")
const fechaHora = (iso?: string | null) => {
  if (!iso) return "—"
  const d = new Date(iso)
  return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`
}
const duracion = (desde?: string | null, hasta?: string | null) => {
  if (!desde || !hasta) return "—"
  const min = Math.max(0, Math.round((new Date(hasta).getTime() - new Date(desde).getTime()) / 60000))
  const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60
  return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`
}
const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

const ESTADOS: Record<string, { t: string; c: string }> = {
  CERRADA: { t: "Cerrada", c: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  CONFORME: { t: "Cerrada", c: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  EN_ATENCION: { t: "En atención", c: "bg-blue-50 text-blue-700 border-blue-200" },
  ASIGNADA: { t: "Asignada", c: "bg-blue-50 text-blue-700 border-blue-200" },
  EN_REVISION: { t: "En conformidad", c: "bg-purple-50 text-purple-700 border-purple-200" },
  PENDIENTE_DERIVACION: { t: "Por derivar", c: "bg-amber-50 text-amber-700 border-amber-200" },
  DEVUELTA: { t: "Devuelta", c: "bg-orange-50 text-orange-700 border-orange-200" },
  RECHAZADA: { t: "Rechazada", c: "bg-red-50 text-red-700 border-red-200" },
}

/**
 * Registros del procedimiento: solicitudes atendidas con él (todas sus versiones),
 * con tiempos y anexos. Cada fila abre la solicitud con su trazabilidad completa.
 */
export function RegistrosProcedimientoPanel({ procedimientoId }: { procedimientoId: number }) {
  const [detalle, setDetalle] = useState<number | null>(null)
  const [estado, setEstado] = useState<"CERRADAS" | "TODAS">("CERRADAS")
  const [buscar, setBuscar] = useState("")
  const { data = [], isFetching, isError, error } = useGetSolicitudesProcedimientoQuery({ procedimientoId, estado })

  const filas = useMemo(() => {
    const q = sinTildes(buscar.trim())
    if (!q) return data
    return data.filter((r: RegistroSolicitudProcedimiento) =>
      sinTildes([r.codigo, r.asunto, r.areaSolicitante, r.solicitante, r.servicio, r.ingeniero].filter(Boolean).join(" ")).includes(q))
  }, [data, buscar])

  const sinPermiso = isError && (error as { status?: number })?.status === 403

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold"><ClipboardListIcon className="h-4 w-4 text-emerald-600" />Registros de ejecución</h3>
          <p className="text-xs text-muted-foreground">Solicitudes atendidas con este procedimiento. Pulsa «Ver detalle» para revisar sus anexos firmados, evidencias y tiempos sin salir de aquí.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <SearchIcon className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar código, área, persona…" className="h-8 w-56 pl-8 text-xs" />
          </div>
          <div className="flex rounded-lg border p-0.5 text-xs font-semibold">
            {(["CERRADAS", "TODAS"] as const).map((e) => (
              <button key={e} type="button" onClick={() => setEstado(e)}
                className={cn("rounded-md px-2.5 py-1", estado === e ? "bg-brand-red text-white" : "text-muted-foreground hover:bg-muted")}>
                {e === "CERRADAS" ? "Cerradas" : "Todas"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isFetching && !data.length ? (
        <p className="flex items-center gap-2 px-5 py-8 text-sm text-muted-foreground"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Cargando registros…</p>
      ) : sinPermiso ? (
        <p className="px-5 py-8 text-sm text-muted-foreground">No tienes permiso para ver los registros de este procedimiento.</p>
      ) : isError ? (
        <p className="px-5 py-8 text-sm text-destructive">No se pudieron cargar los registros.</p>
      ) : !filas.length ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">
          {buscar ? "Ningún registro coincide con la búsqueda." : estado === "CERRADAS" ? "Aún no hay solicitudes cerradas con este procedimiento." : "Aún no hay solicitudes con este procedimiento."}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-[11px] font-semibold uppercase text-muted-foreground">
                <th className="px-4 py-2.5">Solicitud</th>
                <th className="px-3 py-2.5">Solicitante</th>
                <th className="px-3 py-2.5">Atendido por</th>
                <th className="px-3 py-2.5">Atención</th>
                <th className="px-3 py-2.5">Cierre</th>
                <th className="px-3 py-2.5">Anexos</th>
                <th className="px-3 py-2.5">Estado</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filas.map((r) => {
                const e = ESTADOS[r.estado] ?? { t: r.estado, c: "bg-muted text-muted-foreground border-border" }
                return (
                  <tr key={r.id} className="cursor-pointer border-b last:border-b-0 hover:bg-muted/30" onClick={() => setDetalle(r.id)}>
                    <td className="px-4 py-2.5">
                      <p className="font-mono text-[11px] font-bold text-brand-red">{r.codigo}</p>
                      <p className="font-semibold text-foreground">{r.asunto}</p>
                      <p className="text-muted-foreground">{fechaHora(r.fechaSolicitud)}{r.version ? ` · v${r.version}` : ""}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium">{r.solicitante ?? "—"}</p>
                      <p className="text-muted-foreground">{r.areaSolicitante ?? ""}{r.servicio ? ` · ${r.servicio}` : ""}</p>
                    </td>
                    <td className="px-3 py-2.5 font-medium">{r.ingeniero ?? <span className="text-muted-foreground">—</span>}</td>
                    <td className="px-3 py-2.5">
                      <p className="font-mono">{fechaHora(r.inicioAtencion)}</p>
                      <p className="font-mono">{fechaHora(r.finAtencion)}</p>
                      <p className="font-semibold">{duracion(r.inicioAtencion, r.finAtencion)}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-mono">{fechaHora(r.fechaCierre)}</p>
                      <p className="text-muted-foreground">Total: {duracion(r.fechaSolicitud, r.fechaCierre)}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      {r.anexos.total ? <span><strong>{r.anexos.firmados}</strong>/{r.anexos.total} firmados</span> : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-3 py-2.5"><span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-bold", e.c)}>{e.t}</span></td>
                    <td className="px-3 py-2.5 text-right">
                      <Button size="sm" variant="outline" className="h-7 gap-1 text-[11px]" onClick={(ev) => { ev.stopPropagation(); setDetalle(r.id) }}>
                        <EyeIcon className="h-3 w-3" />Ver detalle
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {detalle !== null && <RegistroSolicitudModal solicitudId={detalle} onClose={() => setDetalle(null)} />}
    </div>
  )
}
