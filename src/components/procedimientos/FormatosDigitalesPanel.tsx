import { useEffect, useMemo, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import toast from "react-hot-toast"
import { CheckCircle2Icon, EyeIcon, FileWarningIcon, LayersIcon, PencilLineIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SectionCard } from "@/components/ui/section-card"
import { EmptyState } from "@/components/ui/empty-state"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  useActualizarAsociacionMutation,
  useAsociarFormatoMutation,
  useGetFormatosProcedimientoQuery,
  useQuitarAsociacionMutation,
  type FormatoAsociado,
} from "@/modules/formato/api/formatoApi"
import { cargarFormato, existeFormato, formatosDisponibles } from "@/formatos/registro"
import { QUIEN_LLENA, ETIQUETA_MOMENTO, type MomentoFormato } from "@/formatos/tipos"
import { mensajeError } from "@/lib/notify"
import { SelectNativo } from "@/components/ui/select-nativo"

const MOMENTOS = Object.keys(ETIQUETA_MOMENTO) as MomentoFormato[]
const selectClase = "h-[34px] rounded-[10px] border border-input bg-white px-2.5 text-sm"

/**
 * Formatos digitales (anexos que se llenan en el sistema) de una versión
 * de procedimiento. Cada formato es un componente en src/formatos/.
 */
export function FormatosDigitalesPanel({ procedimiento, puedeEditar }: { procedimiento: { id: number; codigo: string }; puedeEditar: boolean }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { data: asociados = [], isLoading } = useGetFormatosProcedimientoQuery({ procedimientoId: procedimiento.id })

  // Si se llega con #formatos-digitales, desplazarse hasta este panel
  useEffect(() => {
    if (location.hash === "#formatos-digitales" && !isLoading) {
      document.getElementById("formatos-digitales")?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }, [location.hash, isLoading])
  const [asociar, { isLoading: asociando }] = useAsociarFormatoMutation()
  const [actualizar] = useActualizarAsociacionMutation()
  const [quitar, { isLoading: quitando }] = useQuitarAsociacionMutation()
  const [porQuitar, setPorQuitar] = useState<FormatoAsociado | null>(null)
  const [seleccion, setSeleccion] = useState("")

  const yaAsociado = (codigo: string, revision: string) => asociados.some((a) => a.codigo === codigo && a.revision === revision)

  // Formatos digitalizados en el código: primero los de este procedimiento.
  const disponibles = useMemo(() => {
    const prefijo = `${procedimiento.codigo.toUpperCase()}-`
    return formatosDisponibles()
      .filter((f) => !yaAsociado(f.codigo, f.revision))
      .sort((a, b) => Number(!a.codigo.startsWith(prefijo)) - Number(!b.codigo.startsWith(prefijo)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asociados, procedimiento.codigo])
  const propios = disponibles.filter((f) => f.codigo.startsWith(`${procedimiento.codigo.toUpperCase()}-`))

  const agregar = async (codigo: string, revision: string, silencioso = false) => {
    const def = await cargarFormato(codigo, revision)
    if (!def) return false
    try {
      await asociar({
        procedimientoId: procedimiento.id,
        data: { codigo, revision, nombre: def.meta.nombre, anexo: def.meta.anexo, momento: def.meta.momentoSugerido },
      }).unwrap()
      if (!silencioso) toast.success(`${def.meta.anexo ?? codigo} agregado.`)
      return true
    } catch (error) {
      toast.error(mensajeError(error, "No se pudo agregar el formato."))
      return false
    }
  }

  const agregarSeleccion = async () => {
    const [codigo, revision] = seleccion.split("@")
    if (codigo && revision && (await agregar(codigo, revision))) setSeleccion("")
  }

  const agregarTodos = async () => {
    // En el orden de los anexos (Anexo 2, 3, 4…)
    const conMeta = await Promise.all(propios.map(async (f) => ({ ...f, def: await cargarFormato(f.codigo, f.revision) })))
    const numero = (anexo?: string) => Number(anexo?.match(/\d+/)?.[0] ?? 999)
    conMeta.sort((a, b) => numero(a.def?.meta.anexo) - numero(b.def?.meta.anexo))
    let n = 0
    for (const f of conMeta) if (await agregar(f.codigo, f.revision, true)) n++
    if (n) toast.success(`${n} formato(s) agregado(s).`)
  }

  const cambiarMomento = async (a: FormatoAsociado, momento: MomentoFormato) => {
    try {
      await actualizar({ id: a.id, procedimientoId: procedimiento.id, data: { momento } }).unwrap()
      toast.success("Momento actualizado.")
    } catch (error) {
      toast.error(mensajeError(error, "No se pudo actualizar."))
    }
  }

  const cambiarObligatorio = async (a: FormatoAsociado, obligatorio: boolean) => {
    try {
      await actualizar({ id: a.id, procedimientoId: procedimiento.id, data: { obligatorio } }).unwrap()
    } catch (error) {
      toast.error(mensajeError(error, "No se pudo actualizar."))
    }
  }

  const confirmarQuitar = async () => {
    if (!porQuitar) return
    try {
      await quitar({ id: porQuitar.id, procedimientoId: procedimiento.id }).unwrap()
      toast.success("Formato quitado de esta versión.")
    } catch (error) {
      toast.error(mensajeError(error, "No se pudo quitar el formato."))
    } finally {
      setPorQuitar(null)
    }
  }

  const rutaFormato = (a: FormatoAsociado) =>
    `/inicio/formatos/${encodeURIComponent(a.codigo)}/${encodeURIComponent(a.revision)}?procedimientoId=${procedimiento.id}&asociacionId=${a.id}`

  return (
    <div id="formatos-digitales" className="scroll-mt-20">
    <SectionCard
      flush
      title={<span className="flex items-center gap-2"><LayersIcon className="h-4 w-4 text-brand-red" />Formatos digitales</span>}
      description="Anexos que se llenan en el sistema. Indica quién llena cada uno: el solicitante (al registrar o al dar conformidad) o el responsable que atiende."
      action={puedeEditar && propios.length > 1 ? (
        <Button type="button" variant="outline" className="gap-1.5" disabled={asociando} onClick={() => void agregarTodos()}>
          <PlusIcon className="h-4 w-4" />Agregar los {propios.length} de {procedimiento.codigo}
        </Button>
      ) : undefined}
    >
      {isLoading ? null : asociados.length === 0 ? (
        <EmptyState icon={<LayersIcon />} title="Sin formatos digitales" description="Agrega los anexos que se llenarán en el sistema para esta versión del procedimiento." />
      ) : (
        <ul>
          {asociados.map((a) => {
            const digital = existeFormato(a.codigo, a.revision)
            return (
              <li key={a.id} className="flex flex-wrap items-center gap-3 border-b border-[#EEF0F4] px-5 py-3 last:border-b-0">
                <div className="min-w-0 flex-1">
                  <p className="text-[0.88rem] font-semibold text-brand-ink">{a.anexo ? `${a.anexo} · ` : ""}{a.nombre}</p>
                  <p className="flex items-center gap-2 text-xs text-brand-slate">
                    <span className="font-mono">{a.codigo} rev. {a.revision}</span>
                    {digital ? (
                      <span className="inline-flex items-center gap-1 text-[#0B7A55]"><CheckCircle2Icon className="h-3 w-3" />Digitalizado</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#92400E]"><FileWarningIcon className="h-3 w-3" />Falta su componente</span>
                    )}
                  </p>
                </div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-brand-slate">
                  <input type="checkbox" className="size-4 accent-[#A71100]" checked={a.obligatorio} disabled={!puedeEditar}
                    onChange={(e) => void cambiarObligatorio(a, e.target.checked)} />
                  Obligatorio
                </label>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-brand-slate">
                  Lo llena
                  <SelectNativo className={selectClase} value={a.momento} disabled={!puedeEditar} aria-label="Quién lo llena"
                    onChange={(e) => void cambiarMomento(a, e.target.value as MomentoFormato)}>
                    {MOMENTOS.map((m) => <option key={m} value={m}>{QUIEN_LLENA[m]}</option>)}
                  </SelectNativo>
                </label>
                <div className="flex gap-1.5">
                  <Button type="button" size="sm" variant="outline" className="gap-1" disabled={!digital} onClick={() => navigate(rutaFormato(a))}>
                    {a.momento === "INTERNO" ? <PencilLineIcon className="h-3.5 w-3.5" /> : <EyeIcon className="h-3.5 w-3.5" />}
                    {a.momento === "INTERNO" ? "Llenar" : "Vista previa"}
                  </Button>
                  {puedeEditar && (
                    <Button type="button" size="sm" variant="ghost" aria-label={`Quitar ${a.nombre}`} className="text-brand-red" onClick={() => setPorQuitar(a)}>
                      <Trash2Icon className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {puedeEditar && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border bg-[#F8F9FB] px-5 py-3">
          <SelectNativo className={`${selectClase} min-w-[260px] flex-1`} value={seleccion} onChange={(e) => setSeleccion(e.target.value)} aria-label="Formato a agregar">
            <option value="">{disponibles.length ? "Elige un formato digitalizado…" : "No hay más formatos digitalizados"}</option>
            {disponibles.map((f) => <option key={`${f.codigo}@${f.revision}`} value={`${f.codigo}@${f.revision}`}>{f.codigo} · rev. {f.revision}</option>)}
          </SelectNativo>
          <Button type="button" variant="outline" className="gap-1.5" disabled={!seleccion || asociando} onClick={() => void agregarSeleccion()}>
            <PlusIcon className="h-4 w-4" />Agregar
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={porQuitar !== null}
        onOpenChange={(o) => { if (!o) setPorQuitar(null) }}
        title={`¿Quitar ${porQuitar?.anexo ?? "el formato"} de esta versión?`}
        description="Ya no se pedirá en las nuevas solicitudes. Los formatos ya llenados se conservan."
        confirmText="Quitar formato"
        isDangerous
        isLoading={quitando}
        onConfirm={() => void confirmarQuitar()}
      />
    </SectionCard>
    </div>
  )
}
