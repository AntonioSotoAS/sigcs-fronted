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
  TriangleAlertIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { SectionCard } from "@/components/ui/section-card"
import { EmptyState } from "@/components/ui/empty-state"
import {
  useCrearNuevaVersionMutation,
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

/** Sugiere el siguiente número: 1.0 → 1.1, 2 → 3, 1.9 → 1.10 */
function siguienteVersion(actual?: string, existentes: string[] = []): string {
  const base = (actual ?? "1.0").trim()
  const partes = base.split(".")
  const ultima = Number(partes[partes.length - 1])
  let sugerida = Number.isInteger(ultima)
    ? [...partes.slice(0, -1), String(ultima + 1)].join(".")
    : `${base}-2`
  // Evita sugerir una versión que ya existe
  let intentos = 0
  while (existentes.includes(sugerida) && intentos < 50) {
    const p = sugerida.split(".")
    const n = Number(p[p.length - 1])
    sugerida = [...p.slice(0, -1), String(n + 1)].join(".")
    intentos++
  }
  return sugerida
}

const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" })

/* ------------------------------------------------------------------ */
/* Botón + diálogo "Nueva versión"                                     */
/* ------------------------------------------------------------------ */
export function NuevaVersionButton({ procedimiento }: { procedimiento: ProcedimientoBase }) {
  const navigate = useNavigate()
  const { tienePermiso } = usePermisosGestion()
  const { data: versiones = [] } = useGetVersionesProcedimientoQuery(procedimiento.id)
  const [crear, { isLoading }] = useCrearNuevaVersionMutation()

  const [abierto, setAbierto] = useState(false)
  const [version, setVersion] = useState("")
  const [motivo, setMotivo] = useState("")
  const [vigente, setVigente] = useState(true)

  const abrir = () => {
    const numeros = versiones.map((v) => v.version)
    const mayor = versiones.length ? versiones.map((v) => v.version).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).pop() : procedimiento.version
    setVersion(siguienteVersion(mayor, numeros))
    setMotivo("")
    setVigente(true)
    setAbierto(true)
  }

  const yaExiste = versiones.some((v) => v.version === version.trim())

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!version.trim() || yaExiste) return
    try {
      const nueva = await crear({
        id: procedimiento.id,
        data: { version: version.trim(), esPrincipal: vigente, motivo: motivo.trim() || undefined },
      }).unwrap()
      toast.success(`Versión ${nueva.version} creada. Sube ahora el PDF y los formatos actualizados.`)
      setAbierto(false)
      navigate(`/inicio/procesos/editar/${nueva.id}`)
    } catch (error) {
      toast.error(mensajeError(error, "No se pudo crear la nueva versión."))
    }
  }

  if (!tienePermiso("procedimientos.crear")) return null

  return (
    <>
      <Button variant="outline" onClick={abrir} className="gap-1.5 shrink-0">
        <GitBranchPlusIcon className="h-4 w-4" />
        Nueva versión
      </Button>

      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={onSubmit} className="grid gap-5">
            <DialogHeader>
              <DialogTitle>Nueva versión de {procedimiento.codigo}</DialogTitle>
              <DialogDescription>
                Se copian los datos y los pasos de la versión {procedimiento.version ?? "actual"}. El PDF y los
                formatos se suben de nuevo para la nueva versión; los anteriores quedan guardados en el historial.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-1.5">
              <label htmlFor="nv-version" className="text-[0.84rem] font-[650] text-brand-ink">Número de versión</label>
              <Input
                id="nv-version"
                value={version}
                maxLength={20}
                required
                onChange={(e) => setVersion(e.target.value)}
                aria-invalid={yaExiste || undefined}
              />
              {yaExiste && (
                <p className="text-xs text-destructive">Ya existe la versión {version.trim()}. Usa otro número.</p>
              )}
            </div>

            <div className="grid gap-1.5">
              <label htmlFor="nv-motivo" className="text-[0.84rem] font-[650] text-brand-ink">
                Qué cambió <span className="font-normal text-brand-slate">(opcional)</span>
              </label>
              <Textarea
                id="nv-motivo"
                value={motivo}
                maxLength={2000}
                rows={3}
                placeholder="Ej. Se actualizó el plazo del paso 2 y el formato F-01."
                onChange={(e) => setMotivo(e.target.value)}
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-[10px] border border-border bg-[#F8F9FB] p-3">
              <input
                type="checkbox"
                checked={vigente}
                onChange={(e) => setVigente(e.target.checked)}
                className="mt-0.5 size-4 accent-[#A71100]"
              />
              <span className="text-sm">
                <span className="font-semibold text-brand-ink">Marcar como versión vigente</span>
                <span className="block text-xs text-brand-slate">
                  Será la que aparece en la biblioteca y en las nuevas solicitudes.
                </span>
              </span>
            </label>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAbierto(false)}>Cancelar</Button>
              <Button type="submit" disabled={isLoading || !version.trim() || yaExiste} className="gap-1.5">
                {isLoading && <LoaderCircleIcon className="h-4 w-4 animate-spin" />}
                Crear versión
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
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
                <TableRow key={v.id} className={actual ? "bg-[rgb(167_17_0/0.035)]" : undefined}>
                  <TableCell>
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
                      {!actual && (
                        <Button size="sm" variant="outline" className="gap-1" onClick={() => navigate(rutaVersion(v.id))}>
                          {modo === "editar" ? <PencilIcon className="h-3.5 w-3.5" /> : <EyeIcon className="h-3.5 w-3.5" />}
                          {modo === "editar" ? "Editar" : "Ver"}
                        </Button>
                      )}
                      {!v.esPrincipal && tienePermiso("procedimientos.editar") && (
                        <Button size="sm" variant="outline" disabled={marcando} onClick={() => void marcarVigente(v)}>
                          Marcar vigente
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
    </SectionCard>
  )
}
