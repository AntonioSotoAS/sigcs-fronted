import { useCallback, useRef, useState } from "react"
import toast from "react-hot-toast"
import { CheckCircle2Icon, CircleDashedIcon, FileTextIcon, LayersIcon, PencilLineIcon, SaveIcon, SendIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SectionCard } from "@/components/ui/section-card"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { FormatoDinamico, DocumentoImprimible } from "@/formatos/FormatoDinamico"
import { cargarFormato, useFormatoDef, validarFormato } from "@/formatos/registro"
import { encontrarHoja } from "@/formatos/snapshot"
import { FirmaDocumento } from "@/components/formatos/FirmaDocumento"
import { FirmarTodosAnexos, type AnexoPorFirmar } from "@/components/formatos/FirmarTodosAnexos"
import type { ContextoFormato, RolFirma } from "@/formatos/tipos"
import { useContextoFormato } from "@/formatos/contexto"
import { QUIEN_LLENA, type ErroresFormato } from "@/formatos/tipos"
import {
  useActualizarRegistroMutation,
  useCrearRegistroMutation,
  useGetFormatosProcedimientoQuery,
  useGetRegistrosSolicitudQuery,
  type FormatoAsociado,
  type RegistroFormato,
} from "@/modules/formato/api/formatoApi"
import { usePermisosGestion } from "@/modules/acceso-gestion/hooks/use-permisos-gestion"
import { useAppSelector } from "@/store/hooks"
import { mensajeError } from "@/lib/notify"

interface Persona { id: number; nombres?: string; apellidoPaterno?: string; apellidoMaterno?: string; dni?: string }
interface SolicitudBase {
  id: number
  codigo: string
  asunto: string
  descripcion: string
  fechaSolicitud?: string
  estado?: string
  solicitante: Persona
  asignadoA?: Persona | null
  jefeSolicitante?: Persona | null
  areaSolicitante?: { nombre?: string } | null
  procedimientoDestino: { id: number; codigo?: string; version?: string; nombre?: string } | null
  opcionServicio?: { nombre: string; codigoFormato?: string | null } | null
}

type SolicitudConProcedimiento = SolicitudBase & { procedimientoDestino: NonNullable<SolicitudBase["procedimientoDestino"]> }

type Fila = { asociacion: FormatoAsociado | null; registro?: RegistroFormato; codigo: string; revision: string; nombre: string; anexo?: string | null; momento: FormatoAsociado["momento"] }

/** Formatos digitales de una solicitud: ver los llenados y llenar los pendientes. */
export function FormatosSolicitudPanel({ solicitud }: { solicitud: SolicitudBase }) {
  // El procedimiento lo define el área destino al derivar; antes no hay formatos.
  if (!solicitud.procedimientoDestino) {
    return (
      <div className="flex items-start gap-2.5 rounded-[12px] border border-border bg-white px-4 py-3 text-sm text-brand-slate">
        <LayersIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Los formatos aparecerán cuando el área destino defina el procedimiento al derivar la solicitud.</span>
      </div>
    )
  }
  return <PanelFormatos solicitud={solicitud as SolicitudConProcedimiento} />
}

function PanelFormatos({ solicitud }: { solicitud: SolicitudConProcedimiento }) {
  const usuario = useAppSelector((s) => s.auth.user)
  const { tienePermiso } = usePermisosGestion()
  const { data: asociados = [] } = useGetFormatosProcedimientoQuery({ procedimientoId: solicitud.procedimientoDestino.id })
  const { data: registros = [], refetch: recargarRegistros } = useGetRegistrosSolicitudQuery(solicitud.id)
  const [crear, { isLoading: creando }] = useCrearRegistroMutation()
  const [actualizar, { isLoading: actualizando }] = useActualizarRegistroMutation()
  const contexto = useContextoFormato(solicitud, solicitud.procedimientoDestino)

  const [verDocClave, setVerDocClave] = useState<string | null>(null)
  const [llenando, setLlenando] = useState<Fila | null>(null)
  const [valor, setValor] = useState<unknown>(undefined)
  const [errores, setErrores] = useState<ErroresFormato | undefined>()

  // Formatos de la versión + registros cuyo formato ya no está asociado (se muestran igual)
  const filas: Fila[] = [
    ...asociados
      .filter((a) => a.momento !== "INTERNO")
      .map((a) => ({ asociacion: a, registro: registros.find((r) => r.procedimientoFormato?.id === a.id), codigo: a.codigo, revision: a.revision, nombre: a.nombre, anexo: a.anexo, momento: a.momento })),
    ...registros
      .filter((r) => !asociados.some((a) => a.id === r.procedimientoFormato?.id))
      .map((r) => ({ asociacion: null, registro: r, codigo: r.codigo, revision: r.revision, nombre: r.procedimientoFormato?.nombre ?? r.codigo, anexo: r.procedimientoFormato?.anexo, momento: r.procedimientoFormato?.momento ?? "REGISTRO" })),
  ]
  const claveFila = (f: Fila) => (f.asociacion ? `a-${f.asociacion.id}` : `r-${f.registro?.id}`)
  // Se busca en cada render para mostrar siempre el registro actualizado (p. ej. tras firmar)
  const verDoc = verDocClave ? filas.find((f) => claveFila(f) === verDocClave) ?? null : null

  const puedeFirmar = (rol: RolFirma) => {
    if (rol === "SOLICITANTE") return esSolicitante
    if (rol === "INGENIERO") return usuario?.id === solicitud.asignadoA?.id || tienePermiso("solicitudes.completar_etapa") || tienePermiso("solicitudes.iniciar_atencion")
    return tienePermiso("procedimientos.editar") || tienePermiso("solicitudes.derivar") || tienePermiso("gestion.roles.administrar")
  }


  const esSolicitante = usuario?.id === solicitud.solicitante.id
  const puedeLlenar = (f: Fila) => {
    if (!f.asociacion || f.registro?.estado === "ENVIADO") return false
    // Los formatos del registro se llenan antes de enviar al área destino.
    if (f.momento === "REGISTRO")
      return ["PENDIENTE_APROBACION", "DEVUELTA", "OBSERVADA_ORIGEN"].includes(solicitud.estado ?? "") &&
        (esSolicitante || (!!usuario?.id && solicitud.jefeSolicitante?.id === usuario.id))
    // Los de atención, mientras se atiende; los de conformidad, cuando toca dar conformidad.
    if (f.momento === "ATENCION")
      return ["ASIGNADA", "EN_ATENCION"].includes(solicitud.estado ?? "") &&
        (usuario?.id === solicitud.asignadoA?.id || tienePermiso("solicitudes.completar_etapa") || tienePermiso("solicitudes.iniciar_atencion"))
    if (f.momento === "CONFORMIDAD")
      return solicitud.estado === "EN_REVISION" && (esSolicitante || tienePermiso("solicitudes.dar_conformidad"))
    return false
  }

  // Solo se muestran los anexos que se llenaron y los que a esta persona le toca llenar ahora:
  // los que nadie llenó (no aplicaban) no aparecen para el resto del flujo.
  const visibles = filas.filter((f) => !!f.registro || puedeLlenar(f))

  // Anexos enviados cuya siguiente firma le toca a esta persona: se firman todos de una vez
  const porFirmar: AnexoPorFirmar[] = visibles.flatMap((f) => {
    const r = f.registro
    if (!r || r.estado === "BORRADOR") return []
    const requeridas = r.firmasRequeridas ?? []
    const siguiente = requeridas[r.firmas?.length ?? 0]
    return siguiente && puedeFirmar(siguiente.rol)
      ? [{ registro: r, requeridas, siguiente, titulo: f.anexo ? `${f.anexo} · ${f.nombre}` : f.nombre }]
      : []
  })

  if (visibles.length === 0) return null

  const abrirLlenado = (f: Fila) => {
    setValor(f.registro?.datos)
    setErrores(undefined)
    setLlenando(f)
  }

  const guardar = async (enviar: boolean) => {
    const f = llenando
    if (!f?.asociacion) return
    const def = await cargarFormato(f.codigo, f.revision)
    if (!def) return toast.error("Este formato aún no está digitalizado.")
    const datos = valor ?? def.valoresIniciales(contexto)
    if (enviar) {
      const e = validarFormato(def, datos)
      setErrores(e ?? undefined)
      if (e) return toast.error("Revisa los campos marcados.")
    }
    try {
      // Al enviar se fijan las firmas que lleva el documento (para exigirlas en el flujo).
      const firmasRequeridas = enviar ? def?.meta.firmas : undefined
      if (f.registro) await actualizar({ id: f.registro.id, solicitudId: solicitud.id, datos, enviar, firmasRequeridas }).unwrap()
      else await crear({ procedimientoFormatoId: f.asociacion.id, solicitudId: solicitud.id, datos, enviar, firmasRequeridas }).unwrap()
      toast.success(enviar ? `${f.anexo ?? "Formato"} enviado.` : "Borrador guardado.")
      setLlenando(null)
    } catch (error) {
      toast.error(mensajeError(error, "No se pudo guardar el formato."))
    }
  }

  return (
    <SectionCard flush title={<span className="flex items-center gap-2"><LayersIcon className="h-4 w-4 text-brand-red" />Formatos del procedimiento</span>}
      description="Llena solo los anexos que corresponden a esta solicitud; los que no apliquen se dejan sin llenar. Cuando te toque firmar, usa «Firmar todos»: se firman tus anexos de una vez con Firma PJ.">
      <FirmarTodosAnexos anexos={porFirmar} contexto={contexto} onCambio={() => void recargarRegistros()} />
      <ul>
        {visibles.map((f, i) => {
          const estado = f.registro?.estado
          return (
            <li key={f.asociacion?.id ?? `r-${f.registro?.id ?? i}`} className="flex flex-wrap items-center gap-3 border-b border-[#EEF0F4] px-5 py-3 last:border-b-0">
              <div className="min-w-0 flex-1">
                <p className="text-[0.88rem] font-semibold text-brand-ink">
                  {f.anexo ? `${f.anexo} · ` : ""}{f.nombre}
                  {/* Formato que corresponde a la opción elegida por el solicitante */}
                  {solicitud.opcionServicio?.codigoFormato === f.codigo && (
                    <span className="ml-2 inline-flex rounded-[6px] bg-red-50 px-1.5 py-0.5 align-middle text-[0.7rem] font-semibold text-brand-red ring-1 ring-brand-red/20">Corresponde a «{solicitud.opcionServicio.nombre}»</span>
                  )}
                </p>
                <p className="text-xs text-brand-slate"><span className="font-mono">{f.codigo} rev. {f.revision}</span> · Lo llena: {QUIEN_LLENA[f.momento]}</p>
              </div>
              {estado === "FIRMADO" ? (
                <span className="inline-flex items-center gap-1 rounded-[8px] bg-[#E7F6EF] px-2 py-0.5 text-[0.74rem] font-semibold text-[#0B7A55]"><CheckCircle2Icon className="h-3 w-3" />Firmado</span>
              ) : estado === "ENVIADO" && (f.registro?.firmasRequeridas?.length ?? 0) > (f.registro?.firmas?.length ?? 0) ? (
                <span className="rounded-[8px] bg-[#FEF3C7] px-2 py-0.5 text-[0.74rem] font-semibold text-[#92400E]">
                  Falta firma: {f.registro?.firmasRequeridas?.[f.registro?.firmas?.length ?? 0]?.etiqueta} ({f.registro?.firmas?.length ?? 0}/{f.registro?.firmasRequeridas?.length})
                </span>
              ) : estado === "ENVIADO" && (f.registro?.firmas?.length ?? 0) > 0 ? (
                <span className="rounded-[8px] bg-[#E0F2FE] px-2 py-0.5 text-[0.74rem] font-semibold text-[#0369A1]">Firma {f.registro?.firmas?.length} de {f.registro?.firmasRequeridas?.length}</span>
              ) : estado === "ENVIADO" ? (
                <span className="inline-flex items-center gap-1 rounded-[8px] bg-[#E7F6EF] px-2 py-0.5 text-[0.74rem] font-semibold text-[#0B7A55]"><CheckCircle2Icon className="h-3 w-3" />Enviado</span>
              ) : estado === "BORRADOR" ? (
                <span className="rounded-[8px] bg-[#FEF3C7] px-2 py-0.5 text-[0.74rem] font-semibold text-[#92400E]">Borrador</span>
              ) : (
                f.asociacion?.obligatorio
                  ? <span className="inline-flex items-center gap-1 rounded-[8px] bg-[#FEF3C7] px-2 py-0.5 text-[0.74rem] font-semibold text-[#92400E]"><CircleDashedIcon className="h-3 w-3" />Obligatorio</span>
                  : <span className="inline-flex items-center gap-1 rounded-[8px] bg-[#F1F2F6] px-2 py-0.5 text-[0.74rem] font-semibold text-brand-slate"><CircleDashedIcon className="h-3 w-3" />Opcional</span>
              )}
              <div className="flex gap-1.5">
                {f.registro && (
                  <Button type="button" size="sm" variant="outline" className="gap-1" onClick={() => setVerDocClave(claveFila(f))}>
                    <FileTextIcon className="h-3.5 w-3.5" />Ver documento
                  </Button>
                )}
                {puedeLlenar(f) && (
                  <Button type="button" size="sm" className="gap-1" onClick={() => abrirLlenado(f)}>
                    <PencilLineIcon className="h-3.5 w-3.5" />{f.registro ? "Continuar" : "Llenar"}
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      <Dialog open={verDoc !== null} onOpenChange={(o) => { if (!o) setVerDocClave(null) }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[1180px]">
          <DialogHeader><DialogTitle>{verDoc?.anexo} · {verDoc?.nombre}</DialogTitle></DialogHeader>
          {verDoc?.registro && (
            <DocumentoConFirmas registro={verDoc.registro} contexto={contexto} puedeFirmar={puedeFirmar}
              onCambio={() => void recargarRegistros()} />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={llenando !== null} onOpenChange={(o) => { if (!o && !creando && !actualizando) setLlenando(null) }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[960px]">
          <DialogHeader>
            <DialogTitle>{llenando?.anexo} · {llenando?.nombre}</DialogTitle>
            <DialogDescription>Puedes guardar un borrador y terminarlo después. Al enviarlo queda registrado y ya no se puede modificar.</DialogDescription>
          </DialogHeader>
          {llenando && (
            <FormatoDinamico codigo={llenando.codigo} revision={llenando.revision} modo="formulario" valor={valor} errores={errores} contexto={contexto}
              onChange={(v) => { setValor(v); if (errores) setErrores(undefined) }} />
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={creando || actualizando} onClick={() => void guardar(false)}><SaveIcon className="h-4 w-4" />Guardar borrador</Button>
            <Button type="button" disabled={creando || actualizando} onClick={() => void guardar(true)}><SendIcon className="h-4 w-4" />Enviar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SectionCard>
  )
}

/** Documento A4 (con el código y revisión con que se llenó) + bloque de firmas digitales. */
function DocumentoConFirmas({ registro, contexto, puedeFirmar, onCambio }: {
  registro: RegistroFormato
  contexto: ContextoFormato
  puedeFirmar: (rol: RolFirma) => boolean
  onCambio: () => void
}) {
  const { def } = useFormatoDef(registro.codigo, registro.revision)
  const contenedor = useRef<HTMLDivElement>(null)
  const obtenerHoja = useCallback(() => encontrarHoja(contenedor.current), [])
  return (
    <div className="grid gap-4">
      {registro.estado !== "BORRADOR" && (
        <FirmaDocumento registro={registro} firmasMeta={def?.meta.firmas ?? []} puedeFirmar={puedeFirmar}
          obtenerHoja={obtenerHoja} onCambio={onCambio} />
      )}
      <div ref={contenedor}>
        <DocumentoImprimible codigo={registro.codigo} revision={registro.revision} valor={registro.datos} contexto={contexto} />
      </div>
    </div>
  )
}
