import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import toast from "react-hot-toast"
import {
  CheckCircle2Icon,
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  GitBranchIcon,
  GitBranchPlusIcon,
  HistoryIcon,
  LoaderCircleIcon,
  PaperclipIcon,
  PencilIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { SectionCard } from "@/components/ui/section-card"
import { EmptyState } from "@/components/ui/empty-state"
import {
  useDeleteProcedimientoMutation,
  useGetVersionesProcedimientoQuery,
  useUpdateProcedimientoMutation,
  type VersionProcedimiento,
} from "@/modules/procedimiento/api/procedimientoApi"
import { usePermisosGestion } from "@/modules/acceso-gestion/hooks/use-permisos-gestion"
import { useArchivoAutorizado } from "@/modules/archivos/useArchivoAutorizado"
import { mensajeError } from "@/lib/notify"
import { baseApi } from "@/store/api/baseApi"
import { useAppDispatch } from "@/store/hooks"

interface ProcedimientoBase {
  id: number
  codigo: string
  nombre: string
  version?: string
  esPrincipal?: boolean
}

const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" })

/* ------------------------------------------------------------------ */
/* Botón "Nueva versión": abre la pantalla de nueva versión (nada se   */
/* crea hasta pulsar «Guardar versión» en esa pantalla)                */
/* ------------------------------------------------------------------ */
export function NuevaVersionButton({ procedimiento }: { procedimiento: ProcedimientoBase }) {
  const navigate = useNavigate()
  const { tienePermiso } = usePermisosGestion()
  if (!tienePermiso("procedimientos.crear")) return null
  return (
    <Button type="button" variant="outline" onClick={() => navigate(`/inicio/procesos/nueva-version/${procedimiento.id}`)} className="gap-1.5 shrink-0">
      <GitBranchPlusIcon className="h-4 w-4" />
      Nueva versión
    </Button>
  )
}

/* ------------------------------------------------------------------ */
/* Aviso cuando se está viendo una versión que no es la vigente        */
/* ------------------------------------------------------------------ */
export function AvisoVersionHistorica({ procedimiento, modo = "detalle" }: { procedimiento: ProcedimientoBase; modo?: "detalle" | "editar" }) {
  const { data: versiones = [] } = useGetVersionesProcedimientoQuery(procedimiento.id)
  if (procedimiento.esPrincipal !== false) return null
  const vigente = versiones.find((v) => v.esPrincipal)
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-[#FDE68A] bg-[#FEF3C7] px-4 py-3 text-sm text-[#92400E]">
      <TriangleAlertIcon className="h-4 w-4 shrink-0" />
      <span className="flex-1">
        Estás viendo la versión <strong>{procedimiento.version}</strong>, que no es la vigente.
      </span>
      {vigente && (
        <Link to={`/inicio/procesos/${modo === "editar" ? "editar" : "detalle"}/${vigente.id}`} className="font-semibold underline underline-offset-2">
          Ir a la versión vigente ({vigente.version})
        </Link>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Historial de versiones                                              */
/* ------------------------------------------------------------------ */
export function HistorialVersiones({
  procedimiento,
  modo = "detalle",
  className,
}: {
  procedimiento: ProcedimientoBase
  /** "editar": las filas llevan a la pantalla de edición de cada versión */
  modo?: "detalle" | "editar"
  className?: string
}) {
  const rutaVersion = (id: number) =>
    modo === "editar" ? `/inicio/procesos/editar/${id}` : `/inicio/procesos/detalle/${id}`
  const navigate = useNavigate()
  const { tienePermiso } = usePermisosGestion()
  const { descargar } = useArchivoAutorizado()
  const { data: versiones = [], isLoading, isError, refetch } = useGetVersionesProcedimientoQuery(procedimiento.id)
  const [actualizar, { isLoading: marcando }] = useUpdateProcedimientoMutation()
  const dispatch = useAppDispatch()
  const [eliminar, { isLoading: eliminando }] = useDeleteProcedimientoMutation()
  const [porDescartar, setPorDescartar] = useState<VersionProcedimiento | null>(null)

  const descartar = async () => {
    const v = porDescartar
    if (!v) return
    try {
      await eliminar(v.id).unwrap()
      toast.success(`Versión ${v.version} descartada.`)
      setPorDescartar(null)
      if (v.id === procedimiento.id) {
        const otra = versiones.find((x) => x.id !== v.id)
        navigate(otra ? rutaVersion(otra.id) : "/inicio/configuracion/procedimientos")
      }
    } catch (error) {
      toast.error(mensajeError(error, "No se pudo descartar la versión."))
      setPorDescartar(null)
    }
  }

  const marcarVigente = async (v: VersionProcedimiento) => {
    try {
      await actualizar({ id: v.id, data: { esPrincipal: true } }).unwrap()
      // La versión que se estaba viendo dejó de ser vigente: refrescarla
      dispatch(baseApi.util.invalidateTags([{ type: "Proceso", id: procedimiento.id }]))
      toast.success(`La versión ${v.version} ahora es la vigente.`)
      // En edición se pasa a la versión vigente para no guardar datos desactualizados
      if (modo === "editar") navigate(rutaVersion(v.id))
    } catch (error) {
      toast.error(mensajeError(error, "No se pudo cambiar la versión vigente."))
    }
  }

  return (
    <SectionCard
      flush
      title={<span className="flex items-center gap-2"><HistoryIcon className="h-4 w-4 text-brand-red" />Historial de versiones</span>}
      description="Cada versión guarda su propio PDF y sus formatos. Crea una nueva versión cuando el procedimiento cambie."
      action={<NuevaVersionButton procedimiento={procedimiento} />}
      className={className}
    >
      {isError ? (
        <EmptyState
          title="No se pudo cargar el historial"
          description="Revisa tu conexión y vuelve a intentarlo."
          action={<Button variant="outline" onClick={() => void refetch()}>Reintentar</Button>}
        />
      ) : isLoading ? (
        <div className="flex justify-center py-10"><LoaderCircleIcon className="h-6 w-6 animate-spin text-brand-red" /></div>
      ) : versiones.length === 0 ? (
        <EmptyState icon={<GitBranchIcon />} title="Sin versiones registradas" description="Crea una nueva versión cuando el procedimiento cambie." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Versión</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Archivos</TableHead>
              <TableHead>Registrada</TableHead>
              <TableHead data-acciones className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {versiones.map((v) => {
              const actual = v.id === procedimiento.id
              return (
                <TableRow key={v.id}>
                  <TableCell className={actual ? "shadow-[inset_3px_0_0_#A71100]" : undefined}>
                    <div className="font-mono font-semibold text-brand-ink">v{v.version}</div>
                    <div className="text-xs text-brand-slate">{actual ? (modo === "editar" ? "Estás editando esta" : "Estás viendo esta") : v.nombre}</div>
                  </TableCell>
                  <TableCell>
                    {v.esPrincipal ? (
                      <span className="inline-flex items-center gap-1 rounded-[8px] bg-[#E7F6EF] px-2 py-0.5 text-[0.74rem] font-semibold text-[#0B7A55]">
                        <CheckCircle2Icon className="h-3 w-3" />Vigente
                      </span>
                    ) : (
                      <span className="rounded-[8px] bg-[#F1F2F6] px-2 py-0.5 text-[0.74rem] font-semibold text-brand-slate">Histórica</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3 text-xs text-brand-slate">
                      <span className={`inline-flex items-center gap-1 ${v.tienePdf ? "text-brand-ink" : ""}`}>
                        <FileTextIcon className="h-3.5 w-3.5" />{v.tienePdf ? "PDF" : "Sin PDF"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <PaperclipIcon className="h-3.5 w-3.5" />{v.totalFormatos} {v.totalFormatos === 1 ? "formato" : "formatos"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-brand-slate">{fecha(v.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {v.tienePdf && (
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Descargar PDF de la versión ${v.version}`}
                          title="Descargar PDF"
                          onClick={() => void descargar(`/procedimiento/${v.id}/pdf`, `${v.codigo}-v${v.version}.pdf`)}
                        >
                          <DownloadIcon className="h-4 w-4" />
                        </Button>
                      )}
                      {!actual && modo === "detalle" && (
                        <Button size="sm" variant="outline" className="gap-1" onClick={() => navigate(`/inicio/procesos/detalle/${v.id}`)}>
                          <EyeIcon className="h-3.5 w-3.5" />Ver
                        </Button>
                      )}
                      {tienePermiso("procedimientos.editar") && !(actual && modo === "editar") && (
                        <Button size="sm" variant="outline" className="gap-1" onClick={() => navigate(`/inicio/procesos/editar/${v.id}`)}>
                          <PencilIcon className="h-3.5 w-3.5" />Editar
                        </Button>
                      )}
                      {!v.esPrincipal && tienePermiso("procedimientos.editar") && (
                        <Button size="sm" variant="outline" disabled={marcando} onClick={() => void marcarVigente(v)}>
                          Marcar vigente
                        </Button>
                      )}
                      {tienePermiso("procedimientos.desactivar") && versiones.length > 1 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Descartar la versión ${v.version}`}
                          title="Descartar versión"
                          className="text-brand-red hover:text-brand-red-dark"
                          onClick={() => setPorDescartar(v)}
                        >
                          <Trash2Icon className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
      <ConfirmDialog
        open={porDescartar !== null}
        onOpenChange={(o) => { if (!o) setPorDescartar(null) }}
        title={`¿Descartar la versión ${porDescartar?.version ?? ""}?`}
        description={porDescartar?.esPrincipal
          ? "Es la versión vigente: la versión más reciente que quede pasará a ser la vigente. La versión descartada deja de mostrarse."
          : "La versión deja de mostrarse en el historial y en la biblioteca."}
        confirmText="Descartar versión"
        isDangerous
        isLoading={eliminando}
        onConfirm={() => void descartar()}
      />
    </SectionCard>
  )
}
