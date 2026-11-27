import { useCallback, useRef, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { skipToken } from "@reduxjs/toolkit/query"
import toast from "react-hot-toast"
import { FileTextIcon, LoaderCircleIcon, PencilLineIcon, SaveIcon, SendIcon } from "lucide-react"
import { AppTopbar } from "@/components/app-topbar"
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/ui/page-header"
import { FormatoDinamico, DocumentoImprimible } from "@/formatos/FormatoDinamico"
import { useFormatoDef, validarFormato } from "@/formatos/registro"
import { useContextoFormato } from "@/formatos/contexto"
import type { ErroresFormato } from "@/formatos/tipos"
import { useGetProcedimientoQuery } from "@/modules/procedimiento/api/procedimientoApi"
import { useActualizarRegistroMutation, useCrearRegistroMutation, useGetFormatosProcedimientoQuery, useLazyGetRegistrosProcedimientoQuery, type RegistroFormato } from "@/modules/formato/api/formatoApi"
import { FirmaDocumento } from "@/components/formatos/FirmaDocumento"
import { encontrarHoja } from "@/formatos/snapshot"
import type { RolFirma } from "@/formatos/tipos"
import { usePermisosGestion } from "@/modules/acceso-gestion/hooks/use-permisos-gestion"
import { mensajeError } from "@/lib/notify"
import { cn } from "@/lib/utils"

/**
 * Vista de un formato digital: formulario y documento A4.
 * Si es un registro interno (momento INTERNO) permite guardarlo.
 */
export function FormatoPage() {
  const navigate = useNavigate()
  const { codigo = "", revision = "" } = useParams()
  const [params] = useSearchParams()
  const procedimientoId = Number(params.get("procedimientoId")) || undefined
  const asociacionId = Number(params.get("asociacionId")) || undefined

  const { def, cargando } = useFormatoDef(codigo, revision)
  const { data: procedimiento } = useGetProcedimientoQuery(procedimientoId ?? skipToken)
  const { data: asociados = [] } = useGetFormatosProcedimientoQuery(procedimientoId ? { procedimientoId } : skipToken)
  const asociacion = asociados.find((a) => a.id === asociacionId)
  const esInterno = asociacion?.momento === "INTERNO"

  const contexto = useContextoFormato(null, procedimiento ? { id: procedimiento.id, codigo: procedimiento.codigo, version: procedimiento.version, nombre: procedimiento.nombre } : null)

  const [vista, setVista] = useState<"formulario" | "documento">("formulario")
  const [valor, setValor] = useState<unknown>(undefined)
  const [errores, setErrores] = useState<ErroresFormato | undefined>()
  const [registroId, setRegistroId] = useState<number | null>(null)
  const [enviado, setEnviado] = useState(false)
  const [registro, setRegistro] = useState<RegistroFormato | null>(null)
  const [buscarRegistros] = useLazyGetRegistrosProcedimientoQuery()
  const { tienePermiso } = usePermisosGestion()
  const contenedorDoc = useRef<HTMLDivElement>(null)
  const obtenerHoja = useCallback(() => encontrarHoja(contenedorDoc.current), [])
  const puedeFirmar = (rol: RolFirma) =>
    rol === "RESPONSABLE"
      ? tienePermiso("procedimientos.editar") || tienePermiso("solicitudes.derivar") || tienePermiso("gestion.roles.administrar")
      : rol === "INGENIERO" && (tienePermiso("tareas.completar") || tienePermiso("procedimientos.editar"))
  const recargarRegistro = async () => {
    if (!procedimientoId || !registro) return
    const lista = await buscarRegistros({ procedimientoId, codigo }).unwrap().catch(() => [])
    const actual = lista.find((x) => x.id === registro.id)
    if (actual) setRegistro(actual)
  }
  const [crear, { isLoading: creando }] = useCrearRegistroMutation()
  const [actualizar, { isLoading: actualizando }] = useActualizarRegistroMutation()

  const datos = valor ?? def?.valoresIniciales(contexto)

  const guardar = async (enviar: boolean) => {
    if (!def || !asociacion) return
    if (enviar) {
      const e = validarFormato(def, datos)
      setErrores(e ?? undefined)
      if (e) { setVista("formulario"); return toast.error("Revisa los campos marcados.") }
    }
    try {
      const r = registroId
        ? await actualizar({ id: registroId, datos, enviar, firmasRequeridas: enviar ? def?.meta.firmas : undefined }).unwrap()
        : await crear({ procedimientoFormatoId: asociacion.id, datos, enviar, firmasRequeridas: enviar ? def?.meta.firmas : undefined }).unwrap()
      setRegistroId(r.id)
      setRegistro(r)
      setEnviado(r.estado !== "BORRADOR")
      toast.success(enviar ? "Registro guardado y enviado." : "Borrador guardado.")
    } catch (error) {
      toast.error(mensajeError(error, "No se pudo guardar el registro."))
    }
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppTopbar>
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block"><BreadcrumbLink href="/inicio/procesos">Procedimientos</BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem><BreadcrumbPage>{codigo}</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </AppTopbar>

        <div className="flex flex-1 flex-col gap-4 p-4 md:p-8">
          <PageHeader
            icon={<FileTextIcon />}
            title={def ? `${def.meta.anexo ? `${def.meta.anexo} · ` : ""}${def.meta.nombre}` : codigo}
            description={`${codigo} rev. ${revision}${procedimiento ? ` · ${procedimiento.codigo} v${procedimiento.version}` : ""}${esInterno ? " · Registro interno" : " · Vista previa"}`}
            badges={enviado ? <span className="rounded-[8px] bg-[#E7F6EF] px-2 py-0.5 text-[0.74rem] font-semibold text-[#0B7A55]">Enviado</span>
              : registroId ? <span className="rounded-[8px] bg-[#FEF3C7] px-2 py-0.5 text-[0.74rem] font-semibold text-[#92400E]">Borrador</span> : undefined}
            actions={<Button variant="outline" onClick={() => navigate(-1)}>Volver</Button>}
          />

          {cargando ? (
            <div className="flex justify-center py-16"><LoaderCircleIcon className="h-7 w-7 animate-spin text-brand-red" /></div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-[12px] border border-border bg-white p-1" role="tablist">
                  {(["formulario", "documento"] as const).map((v) => (
                    <button key={v} type="button" role="tab" aria-selected={vista === v} onClick={() => setVista(v)}
                      className={cn("flex items-center gap-1.5 rounded-[9px] px-3.5 py-1.5 text-sm font-semibold transition-colors",
                        vista === v ? "bg-brand-gradient text-white" : "text-brand-slate hover:text-brand-ink")}>
                      {v === "formulario" ? <PencilLineIcon className="h-4 w-4" /> : <FileTextIcon className="h-4 w-4" />}
                      {v === "formulario" ? "Llenar" : "Documento"}
                    </button>
                  ))}
                </div>
                {esInterno && !enviado && (
                  <div className="flex gap-2">
                    <Button variant="outline" className="gap-1.5" disabled={creando || actualizando} onClick={() => void guardar(false)}><SaveIcon className="h-4 w-4" />Guardar borrador</Button>
                    <Button className="gap-1.5" disabled={creando || actualizando} onClick={() => void guardar(true)}><SendIcon className="h-4 w-4" />Guardar y enviar</Button>
                  </div>
                )}
              </div>

              {vista === "formulario" ? (
                <div className="mx-auto w-full max-w-5xl">
                  <FormatoDinamico codigo={codigo} revision={revision} modo="formulario" valor={datos} contexto={contexto}
                    soloLectura={enviado} errores={errores} onChange={(v) => { setValor(v); if (errores) setErrores(undefined) }} />
                </div>
              ) : (
                <div className="grid gap-4">
                  {registro && registro.estado !== "BORRADOR" && def && (
                    <FirmaDocumento registro={registro} firmasMeta={def.meta.firmas ?? []} puedeFirmar={puedeFirmar}
                      obtenerHoja={obtenerHoja} onCambio={() => void recargarRegistro()} />
                  )}
                  {esInterno && !enviado && (def?.meta.firmas?.length ?? 0) > 0 && (
                    <p className="rounded-[10px] bg-[#F7F8FB] px-3 py-2 text-sm text-brand-slate">Guarda y envía el registro para poder firmarlo.</p>
                  )}
                  <div ref={contenedorDoc}>
                    <DocumentoImprimible codigo={codigo} revision={revision} valor={datos} contexto={contexto} />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
