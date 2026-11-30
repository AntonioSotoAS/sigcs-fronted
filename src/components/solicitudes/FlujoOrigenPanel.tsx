import { useEffect, useRef, useState } from "react"
import toast from "react-hot-toast"
import { AlertTriangleIcon, CheckCircle2Icon, ClipboardCheckIcon, CornerUpLeftIcon, LoaderCircleIcon, SendIcon, UndoIcon, XCircleIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { SelectorProcedimientoDerivacion } from "@/components/solicitudes/SelectorProcedimientoDerivacion"
import {
  useAprobarOrigenMutation,
  useDefinirProcedimientoOrigenMutation,
  useDevolverSolicitudMutation,
  useObservarOrigenMutation,
  useRechazarSolicitudMutation,
  useReenviarSolicitudMutation,
} from "@/modules/solicitud/api/solicitudApi"
import { useGetServiciosApoyoQuery } from "@/modules/servicio-apoyo/servicioApoyoApi"
import type { Solicitud } from "@/modules/solicitud/types"
import { usePermisosGestion } from "@/modules/acceso-gestion/hooks/use-permisos-gestion"
import { useAppSelector } from "@/store/hooks"
import { mensajeError } from "@/lib/notify"

const nombre = (u?: { nombres?: string; apellidoPaterno?: string } | null) =>
  u ? `${u.nombres ?? ""} ${u.apellidoPaterno ?? ""}`.trim() : ""

/** Último comentario de un tipo de movimiento (observación, devolución, rechazo). */
const ultimo = (s: Solicitud, tipo: string) =>
  [...(s.movimientos ?? [])]
    .filter((m) => m.tipoMovimiento === tipo)
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())[0]

type Accion = "observar" | "rechazar" | "devolver" | null

/**
 * Acciones del flujo previo al área de apoyo:
 * jefe del área solicitante (procedimiento + aprobar / observar / rechazar),
 * trabajador (corregir y reenviar) y jefe del área destino (devolver).
 */
export function FlujoOrigenPanel({ solicitud }: { solicitud: Solicitud }) {
  const usuario = useAppSelector((s) => s.auth.user)
  const { gestionId, tienePermiso } = usePermisosGestion()
  const [definir, { isLoading: definiendo }] = useDefinirProcedimientoOrigenMutation()
  const [aprobar, { isLoading: aprobando }] = useAprobarOrigenMutation()
  const [observar, { isLoading: observando }] = useObservarOrigenMutation()
  const [rechazar, { isLoading: rechazando }] = useRechazarSolicitudMutation()
  const [devolver, { isLoading: devolviendo }] = useDevolverSolicitudMutation()
  const [reenviar, { isLoading: reenviando }] = useReenviarSolicitudMutation()

  const [accion, setAccion] = useState<Accion>(null)
  const [motivo, setMotivo] = useState("")
  const [comentario, setComentario] = useState("")
  const [asunto, setAsunto] = useState(solicitud.asunto)

  const esJefeSolicitante = !!usuario?.id && solicitud.jefeSolicitante?.id === usuario.id
  const esSolicitante = !!usuario?.id && solicitud.solicitante?.id === usuario.id
  const esJefeDestino = !!usuario?.id && solicitud.areaDestino?.responsable?.id === usuario.id
  const enRevisionJefe = ["PENDIENTE_APROBACION", "DEVUELTA"].includes(solicitud.estado) && esJefeSolicitante
  const puedeDevolver =
    ["REGISTRADA", "PENDIENTE_DERIVACION"].includes(solicitud.estado) &&
    tienePermiso("solicitudes.derivar") && esJefeDestino

  // Procedimiento sugerido por el servicio pedido: se aplica solo la primera vez.
  const { currentData: servicios = [] } = useGetServiciosApoyoQuery(
    enRevisionJefe && gestionId ? { unidadGestionId: gestionId, areaId: solicitud.areaDestino.id } : { unidadGestionId: 0 },
    { skip: !enRevisionJefe || !gestionId || !solicitud.servicio },
  )
  const sugerido = servicios.find((x) => x.id === solicitud.servicio?.id)?.procedimientoSugerido ?? null
  const aplicado = useRef(false)
  useEffect(() => {
    if (!enRevisionJefe || aplicado.current || solicitud.procedimientoDestino || !sugerido) return
    aplicado.current = true
    definir({ id: solicitud.id, procedimientoDestinoId: sugerido.id }).unwrap().catch(() => { aplicado.current = false })
  }, [enRevisionJefe, solicitud.id, solicitud.procedimientoDestino, sugerido, definir])

  const cambiarProcedimiento = async (v: string) => {
    if (!v || Number(v) === solicitud.procedimientoDestino?.id) return
    try {
      await definir({ id: solicitud.id, procedimientoDestinoId: Number(v) }).unwrap()
      toast.success("Procedimiento actualizado. Revisa sus formatos abajo.")
    } catch (e) { toast.error(mensajeError(e)) }
  }

  const enviar = async () => {
    try {
      await aprobar({ id: solicitud.id, comentario: comentario.trim() || undefined }).unwrap()
      toast.success(`Solicitud enviada a ${solicitud.areaDestino.nombre}.`)
    } catch (e) { toast.error(mensajeError(e)) }
  }

  const confirmarAccion = async () => {
    const m = motivo.trim()
    if (m.length < 3) return toast.error("Escribe el motivo.")
    try {
      if (accion === "observar") await observar({ id: solicitud.id, motivo: m }).unwrap()
      if (accion === "rechazar") await rechazar({ id: solicitud.id, motivo: m }).unwrap()
      if (accion === "devolver") await devolver({ id: solicitud.id, motivo: m }).unwrap()
      toast.success(accion === "observar" ? "Solicitud devuelta al trabajador." : accion === "rechazar" ? "Solicitud rechazada." : "Solicitud devuelta al jefe solicitante.")
      setAccion(null); setMotivo("")
    } catch (e) { toast.error(mensajeError(e)) }
  }

  const reenviarSolicitud = async () => {
    if (!asunto.trim()) return toast.error("El asunto es obligatorio.")
    try {
      await reenviar({ id: solicitud.id, asunto: asunto.trim(), comentario: comentario.trim() || undefined }).unwrap()
      toast.success("Solicitud corregida y reenviada a tu jefe de área.")
    } catch (e) { toast.error(mensajeError(e)) }
  }

  const aviso = (icono: React.ReactNode, titulo: string, texto?: string | null, tono: "ambar" | "rojo" | "azul" = "ambar") => (
    <div className={
      tono === "rojo" ? "flex items-start gap-3 rounded-[12px] border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        : tono === "azul" ? "flex items-start gap-3 rounded-[12px] border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900"
          : "flex items-start gap-3 rounded-[12px] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    }>
      <span className="mt-0.5 shrink-0">{icono}</span>
      <div><p className="font-semibold">{titulo}</p>{texto && <p className="mt-0.5 whitespace-pre-wrap">{texto}</p>}</div>
    </div>
  )

  const titulosDialogo: Record<Exclude<Accion, null>, { t: string; d: string; b: string }> = {
    observar: { t: "Observar y devolver al trabajador", d: "Indica qué debe corregir o completar. La solicitud regresa a quien la registró.", b: "Devolver al trabajador" },
    rechazar: { t: "Rechazar solicitud", d: "La solicitud se cierra y no se envía al área de apoyo.", b: "Rechazar" },
    devolver: { t: "Devolver al jefe del área solicitante", d: "Ej.: el procedimiento no corresponde, se requiere el formulario de otro procedimiento, falta información.", b: "Devolver" },
  }

  const dialogo = accion && (
    <Dialog open onOpenChange={(o) => { if (!o) { setAccion(null); setMotivo("") } }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{titulosDialogo[accion].t}</DialogTitle>
          <DialogDescription>{titulosDialogo[accion].d}</DialogDescription>
        </DialogHeader>
        <Textarea rows={4} value={motivo} maxLength={2000} placeholder="Motivo…" onChange={(e) => setMotivo(e.target.value)} />
        <DialogFooter>
          <Button variant="outline" onClick={() => { setAccion(null); setMotivo("") }}>Cancelar</Button>
          <Button variant={accion === "rechazar" ? "destructive" : "default"} disabled={observando || rechazando || devolviendo} onClick={() => void confirmarAccion()}>
            {(observando || rechazando || devolviendo) && <LoaderCircleIcon className="mr-1.5 h-4 w-4 animate-spin" />}
            {titulosDialogo[accion].b}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )

  // ---- Rechazada
  if (solicitud.estado === "RECHAZADA") {
    const r = ultimo(solicitud, "RECHAZO")
    return aviso(<XCircleIcon className="h-5 w-5" />, `Solicitud rechazada${r?.usuarioOrigen ? ` por ${nombre(r.usuarioOrigen)}` : ""}`, r?.comentario, "rojo")
  }

  // ---- Trabajador: su jefe la observó
  if (solicitud.estado === "OBSERVADA_ORIGEN" && esSolicitante) {
    const o = ultimo(solicitud, "OBSERVACION_ORIGEN")
    return (
      <section className="grid gap-4 rounded-[14px] border border-amber-200 bg-white p-5">
        {aviso(<AlertTriangleIcon className="h-5 w-5" />, `Tu jefe de área observó la solicitud${o?.usuarioOrigen ? ` (${nombre(o.usuarioOrigen)})` : ""}`, o?.comentario)}
        <div className="grid gap-3">
          <label className="grid gap-1.5 text-sm font-medium">Asunto *<Input value={asunto} maxLength={255} onChange={(e) => setAsunto(e.target.value)} /></label>
          <label className="grid gap-1.5 text-sm font-medium">Comentario para tu jefe<Input value={comentario} maxLength={2000} placeholder="Opcional" onChange={(e) => setComentario(e.target.value)} /></label>
        </div>
        <div className="flex justify-end">
          <Button className="gap-1.5" disabled={reenviando} onClick={() => void reenviarSolicitud()}>
            {reenviando ? <LoaderCircleIcon className="h-4 w-4 animate-spin" /> : <SendIcon className="h-4 w-4" />}
            Corregir y reenviar a mi jefe
          </Button>
        </div>
      </section>
    )
  }

  // ---- Jefe del área solicitante: revisar, elegir procedimiento y enviar
  if (enRevisionJefe) {
    const d = solicitud.estado === "DEVUELTA" ? ultimo(solicitud, "DEVOLUCION") : null
    const propia = esSolicitante
    return (
      <section className="grid gap-4 rounded-[14px] border-2 border-brand-red/30 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.04)]">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-red-50 text-brand-red"><ClipboardCheckIcon className="h-5 w-5" /></span>
          <div>
            <h3 className="text-[0.95rem] font-bold text-brand-ink">{propia ? "Completa y envía tu solicitud" : "Revisión del (Jefe/Coordinador/Administrador)"}</h3>
            <p className="text-xs text-brand-slate">
              {propia
                ? `Elige el procedimiento, llena sus formatos y envíala a ${solicitud.areaDestino.nombre}.`
                : `${nombre(solicitud.solicitante)} pide ${solicitud.servicio ? `"${solicitud.servicio.nombre}"` : "apoyo"} a ${solicitud.areaDestino.nombre}. Elige el procedimiento, completa los formatos y envíala, o devuélvela.`}
            </p>
          </div>
        </div>

        {d && aviso(<CornerUpLeftIcon className="h-5 w-5" />, `Devuelta por ${solicitud.areaDestino.nombre}${d.usuarioOrigen ? ` (${nombre(d.usuarioOrigen)})` : ""}`, d.comentario)}

        <div className="grid gap-1.5">
          <p className="text-sm font-semibold text-brand-ink">1. Procedimiento de {solicitud.areaDestino.nombre} *</p>
          <SelectorProcedimientoDerivacion
            id="procedimientoOrigen"
            gestionId={gestionId}
            areaId={solicitud.areaDestino.id}
            value={solicitud.procedimientoDestino ? String(solicitud.procedimientoDestino.id) : ""}
            onChange={(v) => void cambiarProcedimiento(v)}
          />
          {definiendo && <p className="flex items-center gap-1.5 text-xs text-brand-slate"><LoaderCircleIcon className="h-3.5 w-3.5 animate-spin" />Guardando…</p>}
          {sugerido && <p className="text-xs text-brand-slate">Sugerido para "{solicitud.servicio?.nombre}": <strong>{sugerido.codigo}</strong></p>}
        </div>

        <p className="text-sm font-semibold text-brand-ink">2. Formatos del procedimiento</p>
        <p className="-mt-3 text-xs text-brand-slate">
          {solicitud.procedimientoDestino
            ? "Llena los formatos de registro en el panel \"Formatos del procedimiento\" (debajo). Los obligatorios deben quedar enviados."
            : "Aparecerán al elegir el procedimiento."}
        </p>

        <div className="grid gap-1.5">
          <p className="text-sm font-semibold text-brand-ink">3. Enviar</p>
          <Input value={comentario} maxLength={2000} placeholder="Comentario para el área destino (opcional)" onChange={(e) => setComentario(e.target.value)} />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {!propia && solicitud.estado === "PENDIENTE_APROBACION" && (
            <Button variant="outline" className="gap-1.5" onClick={() => setAccion("observar")}><UndoIcon className="h-4 w-4" />Observar y devolver</Button>
          )}
          <Button variant="outline" className="gap-1.5 text-destructive hover:text-destructive" onClick={() => setAccion("rechazar")}><XCircleIcon className="h-4 w-4" />Rechazar</Button>
          <Button className="gap-1.5" disabled={aprobando || !solicitud.procedimientoDestino} onClick={() => void enviar()}>
            {aprobando ? <LoaderCircleIcon className="h-4 w-4 animate-spin" /> : <SendIcon className="h-4 w-4" />}
            Aprobar y enviar a {solicitud.areaDestino.nombre}
          </Button>
        </div>
        {dialogo}
      </section>
    )
  }

  // ---- Esperando al jefe (vista del trabajador u otros)
  if (solicitud.estado === "PENDIENTE_APROBACION" || solicitud.estado === "DEVUELTA") {
    return aviso(<LoaderCircleIcon className="h-5 w-5" />,
      `${solicitud.estado === "DEVUELTA" ? "Devuelta: en revisión" : "Esperando aprobación"} de ${nombre(solicitud.jefeSolicitante) || "el jefe del área solicitante"}`,
      "El jefe de área elige el procedimiento y envía la solicitud al área de apoyo.", "azul")
  }
  if (solicitud.estado === "OBSERVADA_ORIGEN") {
    return aviso(<AlertTriangleIcon className="h-5 w-5" />, "Observada por el jefe de área: el trabajador debe corregirla.", ultimo(solicitud, "OBSERVACION_ORIGEN")?.comentario)
  }

  // ---- Jefe del área destino: puede devolver si el procedimiento no corresponde
  if (puedeDevolver) {
    return (
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border bg-white p-4">
        <div className="flex items-start gap-3 text-sm">
          <CheckCircle2Icon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="font-semibold text-brand-ink">
              Procedimiento indicado: {solicitud.procedimientoDestino ? `${solicitud.procedimientoDestino.codigo} · ${solicitud.procedimientoDestino.nombre}` : "sin definir"}
            </p>
            <p className="text-xs text-brand-slate">
              Lo eligió {nombre(solicitud.jefeSolicitante) || "el jefe del área solicitante"}. Si no corresponde, devuélvela con un comentario.
            </p>
          </div>
        </div>
        <Button variant="outline" className="gap-1.5" onClick={() => setAccion("devolver")}><CornerUpLeftIcon className="h-4 w-4" />Devolver al jefe solicitante</Button>
        {dialogo}
      </section>
    )
  }

  return null
}
