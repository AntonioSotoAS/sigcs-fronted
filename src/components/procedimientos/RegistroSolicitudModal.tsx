import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  CheckCircle2Icon,
  CircleDashedIcon,
  ClipboardListIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  ImageIcon,
  LoaderCircleIcon,
  PaperclipIcon,
  PrinterIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { SolicitudPdfModal } from "@/components/solicitud-pdf-modal"
import { DocumentoImprimible } from "@/formatos/FormatoDinamico"
import { useContextoFormato } from "@/formatos/contexto"
import { useDescargarAdjuntoMutation, useGetSolicitudQuery } from "@/modules/solicitud/api/solicitudApi"
import { useGetRegistrosSolicitudQuery, type RegistroFormato } from "@/modules/formato/api/formatoApi"
import { useArchivoProtegidoMutation } from "@/modules/archivos/archivosApi"
import { gestionActivaId } from "@/modules/archivos/archivoLogic"
import type { AdjuntoSolicitud } from "@/modules/solicitud/types"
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
const nombre = (u?: { nombres?: string; apellidoPaterno?: string } | null) => (u ? `${u.nombres ?? ""} ${u.apellidoPaterno ?? ""}`.trim() : "—")

type Seleccion =
  | { tipo: "resumen" }
  | { tipo: "anexo"; registro: RegistroFormato }
  | { tipo: "evidencia"; adjunto: AdjuntoSolicitud }

/** Archivo protegido en un iframe (PDF) o imagen; el resto se descarga. */
function VisorArchivo({ url, nombreArchivo, cargando, error }: { url: string | null; nombreArchivo: string; cargando: boolean; error?: string | null }) {
  if (cargando) return <div className="grid h-full place-items-center text-sm text-muted-foreground"><span className="flex items-center gap-2"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Cargando…</span></div>
  if (error) return <div className="grid h-full place-items-center p-6 text-center text-sm text-destructive">{error}</div>
  if (!url) return null
  const esImagen = /\.(png|jpe?g|gif|webp)$/i.test(nombreArchivo)
  const esPdf = /\.pdf$/i.test(nombreArchivo) || !/\.\w{2,5}$/.test(nombreArchivo)
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b bg-muted/30 px-3 py-2 text-xs">
        <span className="truncate font-medium">{nombreArchivo}</span>
        <a href={url} download={nombreArchivo} className="inline-flex items-center gap-1 font-semibold text-brand-red hover:underline"><DownloadIcon className="h-3.5 w-3.5" />Descargar</a>
      </div>
      <div className="min-h-0 flex-1 bg-zinc-100">
        {esImagen ? <img src={url} alt={nombreArchivo} className="mx-auto max-h-full object-contain" />
          : esPdf ? <iframe src={url} title={nombreArchivo} className="h-full w-full border-0" />
            : <div className="grid h-full place-items-center text-sm text-muted-foreground">Vista previa no disponible. Usa «Descargar».</div>}
      </div>
    </div>
  )
}

/**
 * Detalle de un registro (solicitud cerrada o en curso) para auditoría:
 * resumen con tiempos, anexos (PDF firmado con Firma PJ o documento) y evidencias.
 */
export function RegistroSolicitudModal({ solicitudId, onClose }: { solicitudId: number; onClose: () => void }) {
  const navigate = useNavigate()
  const { data: solicitud, isLoading } = useGetSolicitudQuery(solicitudId)
  const { data: registros = [] } = useGetRegistrosSolicitudQuery(solicitudId)
  const [obtenerArchivo] = useArchivoProtegidoMutation()
  const [descargarAdjunto] = useDescargarAdjuntoMutation()
  const contexto = useContextoFormato(solicitud ?? null, solicitud?.procedimientoDestino ?? null)

  const [sel, setSel] = useState<Seleccion>({ tipo: "resumen" })
  const [visor, setVisor] = useState<{ clave: string; url: string | null; cargando: boolean; error: string | null }>({ clave: "", url: null, cargando: false, error: null })
  const [verExpediente, setVerExpediente] = useState(false)

  const anexos = registros.filter((r) => r.estado !== "BORRADOR")
  const evidencias = solicitud?.adjuntos ?? []

  // Carga el archivo de la selección (PDF firmado o evidencia) como blob protegido
  useEffect(() => {
    let url: string | null = null
    let vivo = true
    const cargar = async (clave: string, obtener: () => Promise<string>) => {
      setVisor({ clave, url: null, cargando: true, error: null })
      try {
        url = await obtener()
        if (vivo) setVisor({ clave, url, cargando: false, error: null })
        else URL.revokeObjectURL(url)
      } catch (e) {
        const msg = (e as { data?: { message?: string } })?.data?.message ?? "No se pudo cargar el archivo."
        if (vivo) setVisor({ clave, url: null, cargando: false, error: msg })
      }
    }
    if (sel.tipo === "anexo" && sel.registro.tienePdf) {
      void cargar(`a-${sel.registro.id}`, () => obtenerArchivo({ url: `/formatos-digitales/registros/${sel.registro.id}/pdf`, gestionId: gestionActivaId(), pdf: true }).unwrap())
    } else if (sel.tipo === "evidencia") {
      void cargar(`e-${sel.adjunto.id}`, async () => (await descargarAdjunto({ solicitudId, adjuntoId: sel.adjunto.id }).unwrap()).url)
    }
    return () => { vivo = false; if (url) URL.revokeObjectURL(url) }
  }, [sel, solicitudId, obtenerArchivo, descargarAdjunto])

  const atencion = solicitud?.etapas?.find((e) => e.tipoPaso === "EJECUCION")
  const finAtencion = atencion?.estado === "COMPLETADO" ? atencion.fechaFinalizacion : null

  const item = (activo: boolean, icono: React.ReactNode, titulo: string, sub?: React.ReactNode, onClick?: () => void) => (
    <button type="button" onClick={onClick}
      className={cn("flex w-full items-start gap-2.5 rounded-[10px] px-3 py-2 text-left text-xs transition-colors", activo ? "bg-red-50 ring-1 ring-brand-red/30" : "hover:bg-muted/60")}>
      <span className={cn("mt-0.5 shrink-0", activo ? "text-brand-red" : "text-muted-foreground")}>{icono}</span>
      <span className="min-w-0">
        <span className="block truncate font-semibold text-foreground">{titulo}</span>
        {sub && <span className="block text-muted-foreground">{sub}</span>}
      </span>
    </button>
  )

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="h-[88vh] max-h-[88vh] sm:max-w-[1200px] grid-rows-[auto_minmax(0,1fr)]">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm text-brand-red">{solicitud?.codigo ?? "…"}</span>
            <span>{solicitud?.asunto}</span>
          </DialogTitle>
          <DialogDescription>Trazabilidad del registro: anexos firmados, evidencias y tiempos de atención.</DialogDescription>
        </DialogHeader>

        {isLoading || !solicitud ? (
          <div className="grid place-items-center text-sm text-muted-foreground"><LoaderCircleIcon className="h-5 w-5 animate-spin" /></div>
        ) : (
          <div className="grid min-h-0 gap-4 md:grid-cols-[280px_minmax(0,1fr)]">
            {/* Lista */}
            <div className="min-h-0 space-y-4 overflow-y-auto pr-1">
              <div className="space-y-1">
                {item(sel.tipo === "resumen", <ClipboardListIcon className="h-4 w-4" />, "Resumen y trazabilidad", "Datos, tiempos y etapas", () => setSel({ tipo: "resumen" }))}
              </div>
              <div>
                <p className="px-3 pb-1 text-[11px] font-bold uppercase text-muted-foreground">Anexos ({anexos.length})</p>
                {anexos.length ? anexos.map((r) => item(
                  sel.tipo === "anexo" && sel.registro.id === r.id,
                  r.estado === "FIRMADO" ? <ShieldCheckIcon className="h-4 w-4" /> : <FileTextIcon className="h-4 w-4" />,
                  `${r.procedimientoFormato?.anexo ? `${r.procedimientoFormato.anexo} · ` : ""}${r.procedimientoFormato?.nombre ?? r.codigo}`,
                  <span className="flex items-center gap-1">
                    {r.estado === "FIRMADO" ? <><CheckCircle2Icon className="h-3 w-3 text-emerald-600" />Firmado ({r.firmas?.length ?? 0})</>
                      : <><CircleDashedIcon className="h-3 w-3" />{(r.firmas?.length ?? 0) > 0 ? `Firma ${r.firmas?.length}/${r.firmasRequeridas?.length}` : "Sin firma"}</>}
                  </span>,
                  () => setSel({ tipo: "anexo", registro: r }),
                )) : <p className="px-3 text-xs text-muted-foreground">Sin anexos.</p>}
              </div>
              <div>
                <p className="px-3 pb-1 text-[11px] font-bold uppercase text-muted-foreground">Evidencias ({evidencias.length})</p>
                {evidencias.length ? evidencias.map((a) => item(
                  sel.tipo === "evidencia" && sel.adjunto.id === a.id,
                  /\.(png|jpe?g|gif|webp)$/i.test(a.nombre) ? <ImageIcon className="h-4 w-4" /> : <PaperclipIcon className="h-4 w-4" />,
                  a.nombre,
                  `${nombre(a.subidoPor)} · ${fechaHora(a.createdAt)}`,
                  () => setSel({ tipo: "evidencia", adjunto: a }),
                )) : <p className="px-3 text-xs text-muted-foreground">Sin evidencias adjuntas.</p>}
              </div>
              <div className="space-y-1.5 border-t pt-3">
                <Button variant="outline" size="sm" className="w-full gap-1.5" onClick={() => setVerExpediente(true)}><PrinterIcon className="h-3.5 w-3.5" />Expediente PDF</Button>
                <Button variant="ghost" size="sm" className="w-full gap-1.5" onClick={() => navigate(`/inicio/solicitudes/${solicitudId}`)}><ExternalLinkIcon className="h-3.5 w-3.5" />Abrir solicitud completa</Button>
              </div>
            </div>

            {/* Visor */}
            <div className="min-h-0 overflow-hidden rounded-[12px] border bg-white">
              {sel.tipo === "resumen" ? (
                <div className="h-full space-y-4 overflow-y-auto p-5 text-xs">
                  <div className="grid gap-3 sm:grid-cols-3">
                    {[
                      ["Solicitante", `${nombre(solicitud.solicitante)} · ${solicitud.areaSolicitante?.nombre ?? ""}`],
                      ["Servicio", solicitud.servicio?.nombre ?? "—"],
                      ["Procedimiento", solicitud.procedimientoDestino ? `${solicitud.procedimientoDestino.codigo} · v${solicitud.procedimientoDestino.version}` : "—"],
                      ["Solicitud", fechaHora(solicitud.fechaSolicitud)],
                      ["Atendido por", nombre(atencion?.responsable)],
                      ["Cierre", fechaHora(solicitud.fechaCierre)],
                      ["Atención", `${fechaHora(atencion?.fechaInicio)} → ${fechaHora(finAtencion)}`],
                      ["Duración de la atención", duracion(atencion?.fechaInicio, finAtencion)],
                      ["Tiempo total", duracion(solicitud.fechaSolicitud, solicitud.fechaCierre)],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-[10px] border bg-muted/20 p-2.5">
                        <p className="text-[10px] font-bold uppercase text-muted-foreground">{k}</p>
                        <p className="font-semibold text-foreground">{v}</p>
                      </div>
                    ))}
                  </div>
                  <div>
                    <p className="mb-2 text-[11px] font-bold uppercase text-muted-foreground">Etapas</p>
                    <ol className="space-y-1.5">
                      {(solicitud.etapas ?? []).map((e) => (
                        <li key={e.id} className="flex items-start gap-2 rounded-[8px] border px-3 py-2">
                          <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold",
                            e.estado === "COMPLETADO" ? "bg-emerald-600 text-white" : e.estado === "EN_PROCESO" ? "bg-blue-600 text-white" : "bg-muted text-muted-foreground")}>{e.orden}</span>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold">{e.nombre} <span className="font-normal text-muted-foreground">· {nombre(e.responsable)}</span></p>
                            <p className="text-muted-foreground">{fechaHora(e.fechaInicio)} → {fechaHora(e.fechaFinalizacion)}{e.observacion ? ` · ${e.observacion}` : ""}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              ) : sel.tipo === "anexo" ? (
                sel.registro.tienePdf ? (
                  <VisorArchivo url={visor.clave === `a-${sel.registro.id}` ? visor.url : null}
                    cargando={visor.clave !== `a-${sel.registro.id}` || visor.cargando}
                    error={visor.clave === `a-${sel.registro.id}` ? visor.error : null}
                    nombreArchivo={`${sel.registro.codigo}-firmado.pdf`} />
                ) : (
                  <div className="h-full overflow-auto bg-zinc-100 p-4">
                    <p className="mb-3 rounded-[10px] border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Este anexo no tiene PDF firmado; se muestra el documento con los datos registrados.</p>
                    <div className="origin-top scale-[0.8]">
                      <DocumentoImprimible codigo={sel.registro.codigo} revision={sel.registro.revision} valor={sel.registro.datos} contexto={contexto} mostrarBoton={false} />
                    </div>
                  </div>
                )
              ) : (
                <VisorArchivo url={visor.clave === `e-${sel.adjunto.id}` ? visor.url : null}
                  cargando={visor.clave !== `e-${sel.adjunto.id}` || visor.cargando}
                  error={visor.clave === `e-${sel.adjunto.id}` ? visor.error : null}
                  nombreArchivo={sel.adjunto.nombre} />
              )}
            </div>
          </div>
        )}
        {solicitud && <SolicitudPdfModal solicitud={solicitud} open={verExpediente} onOpenChange={setVerExpediente} />}
      </DialogContent>
    </Dialog>
  )
}
