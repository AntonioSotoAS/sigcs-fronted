import { useState } from "react"
import toast from "react-hot-toast"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useDerivarSolicitudMutation, useGetCandidatosDerivacionQuery } from "@/modules/solicitud/api/solicitudApi"
import { useGetAsignacionesAtencionQuery } from "@/modules/servicio-apoyo/servicioApoyoApi"
import type { Solicitud } from "@/modules/solicitud/types"

/**
 * Derivación rápida desde la lista de Solicitudes (antes estaba en la Bandeja de área).
 * Se autocompleta con el personal responsable del procedimiento; el jefe puede cambiarlo.
 */
export function DerivarSolicitudDialog({ solicitud, onClose }: { solicitud: Solicitud; onClose: () => void }) {
  const { currentData: candidatos = [], isFetching: cargando, isError, refetch } =
    useGetCandidatosDerivacionQuery(solicitud.id, { refetchOnMountOrArgChange: true })
  const [derivar, { isLoading: derivando }] = useDerivarSolicitudMutation()
  const [elegido, setElegido] = useState("")
  const [comentario, setComentario] = useState("")

  const sugerido = candidatos.find((c) => c.sugerido)
  // Responsable configurado para el procedimiento (Configuración › Servicios de apoyo)
  const { data: asignaciones = [] } = useGetAsignacionesAtencionQuery()
  const configurado = asignaciones
    .find((g) => g.area.id === solicitud.areaDestino?.id)
    ?.procedimientos.find((p) => p.codigo === solicitud.procedimientoDestino?.codigo)?.responsable ?? null
  const valor = elegido || (sugerido ? String(sugerido.id) : "")
  const seleccionado = candidatos.find((c) => String(c.id) === valor)

  const confirmar = async () => {
    if (!seleccionado) return toast.error("Selecciona a quién derivar.")
    try {
      await derivar({ id: solicitud.id, data: { ingenieroId: seleccionado.id, comentario: comentario.trim() || undefined } }).unwrap()
      toast.success(`${solicitud.codigo} derivada a ${seleccionado.nombres} ${seleccionado.apellidoPaterno}.`)
      onClose()
    } catch (e) {
      toast.error((e as { data?: { message?: string } })?.data?.message || "No se pudo derivar la solicitud.")
    }
  }

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !derivando) onClose() }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Derivar {solicitud.codigo}</DialogTitle>
          <DialogDescription>{solicitud.asunto}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="rounded-lg border bg-muted/30 p-3 text-xs">
            <p className="font-semibold text-muted-foreground">Procedimiento a aplicar</p>
            <p className="mt-0.5 text-sm font-semibold text-foreground">
              {solicitud.procedimientoDestino ? `${solicitud.procedimientoDestino.codigo} · ${solicitud.procedimientoDestino.nombre}` : "Sin procedimiento: devuélvela al jefe solicitante desde el detalle"}
            </p>
          </div>
          <Field>
            <FieldLabel>Responsable que atenderá *</FieldLabel>
            <Select value={valor} onValueChange={(v) => setElegido(v || "")} disabled={cargando || isError}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecciona al responsable">
                  {seleccionado ? `${seleccionado.nombres} ${seleccionado.apellidoPaterno}` : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {candidatos.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.nombres} {c.apellidoPaterno} ({c.username}){c.sugerido ? " · responsable del procedimiento" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {cargando ? <p className="mt-1 text-xs text-muted-foreground">Consultando personal…</p>
              : isError ? <p className="mt-1 text-xs">No se pudo consultar el personal. <button type="button" className="underline" onClick={() => void refetch()}>Reintentar</button></p>
                : candidatos.length === 0 ? <p className="mt-1 text-xs text-muted-foreground">No hay personal del área con permisos para atender.</p>
                  : sugerido && seleccionado?.id === sugerido.id ? <p className="mt-1 text-xs text-emerald-700">Autocompletado: es el responsable de este procedimiento. Puedes elegir a otra persona.</p>
                    : sugerido ? <p className="mt-1 text-xs text-muted-foreground">El responsable del procedimiento es {sugerido.nombres} {sugerido.apellidoPaterno}; elegiste a otra persona.</p>
                      : configurado ? <p className="mt-1 text-xs text-amber-700">El responsable del procedimiento ({configurado.nombres} {configurado.apellidoPaterno ?? ""}) no tiene permisos de atención en esta gestión, por eso no se autoseleccionó.</p>
                        : <p className="mt-1 text-xs text-muted-foreground">Este procedimiento no tiene responsable asignado. Puedes configurarlo en Configuración › Servicios de apoyo.</p>}
          </Field>
          <Field>
            <FieldLabel>Instrucciones (opcional)</FieldLabel>
            <Textarea rows={3} placeholder="Instrucciones para quien atenderá…" value={comentario} onChange={(e) => setComentario(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={derivando}>Cancelar</Button>
          <Button onClick={() => void confirmar()} disabled={derivando || !seleccionado || !solicitud.procedimientoDestino}>
            {derivando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Derivar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
