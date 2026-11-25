import { useMemo, useState } from "react"
import { skipToken } from "@reduxjs/toolkit/query"
import { useNavigate } from "react-router-dom"
import toast from "react-hot-toast"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  FileTextIcon,
  GitBranchPlusIcon,
  LoaderCircleIcon,
  PaperclipIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { PageHeader } from "@/components/ui/page-header"
import { SectionCard } from "@/components/ui/section-card"
import { EmptyState } from "@/components/ui/empty-state"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { EditorCamposProcedimiento } from "@/components/procedimientos/editor/EditorCamposProcedimiento"
import { EditorPasoDialog } from "@/components/procedimientos/editor/EditorPasoDialog"
import { useEditorGestion } from "@/modules/procedimiento/editor/useEditorGestion"
import { useEditorProcedimientoQuery } from "@/modules/procedimiento/editor/editorApi"
import {
  mensajeError,
  type EditorCampos,
  type EditorMiembro,
  type EditorPaso,
  type EditorProcedimiento,
} from "@/modules/procedimiento/editor/editorLogic"
import {
  useCrearNuevaVersionMutation,
  useGetVersionesProcedimientoQuery,
} from "@/modules/procedimiento/api/procedimientoApi"

/** Paso en borrador: conserva los campos extra (tipo, plazo…) del paso original. */
type PasoBorrador = EditorPaso & {
  clave: string
  tipoPaso?: string
  tipoAsignacion?: string
  diasPlazo?: number
  requiereArchivo?: boolean
  requiereConformidad?: boolean
}

function siguienteVersion(existentes: string[], actual: string): string {
  const mayor = [...existentes, actual].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).pop() ?? actual
  const partes = mayor.split(".")
  const ultima = Number(partes[partes.length - 1])
  return Number.isInteger(ultima) ? [...partes.slice(0, -1), String(ultima + 1)].join(".") : `${mayor}-2`
}

const nombreMiembro = (m?: EditorMiembro | null) =>
  m ? `${m.nombres} ${m.apellidoPaterno ?? ""}`.trim() : ""

const tamano = (bytes: number) =>
  bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

export function NuevaVersionForm({ baseId }: { baseId: number }) {
  const navigate = useNavigate()
  const contexto = useEditorGestion()
  const valido = Number.isSafeInteger(baseId) && baseId > 0
  const { currentData: base, isError, refetch } = useEditorProcedimientoQuery(
    valido && contexto.puede("procedimientos.leer") ? baseId : skipToken,
    { refetchOnMountOrArgChange: true },
  )
  const { data: versiones, isSuccess: versionesListas } = useGetVersionesProcedimientoQuery(valido ? baseId : skipToken)

  if (!valido) return <EmptyState title="Procedimiento no válido" description="Vuelve a la biblioteca y elige un procedimiento." />
  if (contexto.cargando) return <p className="p-6 text-sm text-brand-slate">Validando gestión y permisos…</p>
  if (!contexto.puede("procedimientos.crear"))
    return <EmptyState title="No tienes permiso para crear versiones" description="Pide al administrador de la gestión el permiso «procedimientos.crear»." />
  if (isError)
    return <EmptyState title="No se pudo cargar el procedimiento" description="Revisa tu conexión y vuelve a intentarlo." action={<Button variant="outline" onClick={() => void refetch()}>Reintentar</Button>} />
  if (!base || !versionesListas) return <div className="flex justify-center py-16"><LoaderCircleIcon className="h-7 w-7 animate-spin text-brand-red" /></div>

  return (
    <FormularioCargado
      key={base.id}
      base={base}
      existentes={(versiones ?? []).map((v) => v.version)}
      contexto={contexto}
      onCancel={() => navigate(-1)}
      onCreated={(id) => navigate(`/inicio/procesos/detalle/${id}`)}
    />
  )
}

function FormularioCargado({
  base,
  existentes,
  contexto,
  onCancel,
  onCreated,
}: {
  base: EditorProcedimiento
  existentes: string[]
  contexto: ReturnType<typeof useEditorGestion>
  onCancel: () => void
  onCreated: (id: number) => void
}) {
  const [crear, { isLoading: guardando }] = useCrearNuevaVersionMutation()

  const [version, setVersion] = useState(() => siguienteVersion(existentes, base.version))
  const [motivo, setMotivo] = useState("")
  const [campos, setCampos] = useState<EditorCampos>(() => ({
    nombre: base.nombre,
    areaId: base.area.id,
    responsableId: base.responsable?.id,
    objetivo: base.objetivo ?? "",
    descripcion: base.descripcion ?? "",
    alcance: base.alcance ?? "",
    esPrincipal: true,
  }))
  const [pasos, setPasos] = useState<PasoBorrador[]>(() =>
    [...(base.pasos ?? [])]
      .filter((p) => p.activo !== false)
      .sort((a, b) => a.orden - b.orden)
      .map((p, i) => ({ ...(p as PasoBorrador), clave: `base-${p.id ?? i}`, responsableId: p.responsableId ?? p.responsable?.id ?? undefined })),
  )
  const [pdf, setPdf] = useState<File | null>(null)
  const [conservarPdf, setConservarPdf] = useState(false)
  const [formatos, setFormatos] = useState<File[]>([])
  const [conservarFormatos, setConservarFormatos] = useState(false)

  const [dialogoPaso, setDialogoPaso] = useState<{ abierto: boolean; indice?: number }>({ abierto: false })
  const [confirmarSalida, setConfirmarSalida] = useState(false)

  const formatosBase = base.pathFormatos?.length ?? 0
  const versionRepetida = existentes.includes(version.trim())
  const puedeArchivos = contexto.puede("procedimientos.gestionar_archivos")
  const puedePasos = contexto.puede("pasos.crear")

  const hayCambios = useMemo(
    () => motivo.trim() !== "" || pdf !== null || formatos.length > 0 ||
      campos.nombre !== base.nombre || campos.objetivo !== (base.objetivo ?? "") ||
      campos.descripcion !== (base.descripcion ?? "") || campos.alcance !== (base.alcance ?? ""),
    [motivo, pdf, formatos, campos, base],
  )

  const moverPaso = (i: number, delta: number) =>
    setPasos((lista) => {
      const j = i + delta
      if (j < 0 || j >= lista.length) return lista
      const copia = [...lista]
      ;[copia[i], copia[j]] = [copia[j], copia[i]]
      return copia
    })

  const guardarPaso = (datos: Pick<EditorPaso, "nombre" | "descripcion" | "responsableId">) => {
    const responsable = contexto.miembros.find((m) => m.id === datos.responsableId) ?? null
    setPasos((lista) => {
      if (dialogoPaso.indice === undefined) {
        return [...lista, { ...datos, orden: lista.length + 1, responsable, clave: `nuevo-${Date.now()}` }]
      }
      return lista.map((p, i) => (i === dialogoPaso.indice ? { ...p, ...datos, responsable } : p))
    })
    return true
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guardando) return
    if (!version.trim()) return toast.error("Indica el número de la nueva versión.")
    if (versionRepetida) return toast.error(`Ya existe la versión ${version.trim()}. Usa otro número.`)
    if (!campos.nombre.trim()) return toast.error("El nombre del procedimiento es obligatorio.")
    if (!campos.areaId) return toast.error("Selecciona el área del procedimiento.")

    const fd = new FormData()
    fd.append("version", version.trim())
    fd.append("esPrincipal", String(campos.esPrincipal))
    if (motivo.trim()) fd.append("motivo", motivo.trim())
    fd.append("nombre", campos.nombre.trim())
    fd.append("objetivo", campos.objetivo.trim())
    fd.append("descripcion", campos.descripcion.trim())
    fd.append("alcance", campos.alcance.trim())
    fd.append("areaId", String(campos.areaId))
    if (campos.responsableId) fd.append("responsableId", String(campos.responsableId))
    fd.append(
      "pasos",
      JSON.stringify(
        pasos.map((p) => ({
          nombre: p.nombre,
          descripcion: p.descripcion,
          responsableId: p.responsableId,
          tipoPaso: p.tipoPaso,
          tipoAsignacion: p.tipoAsignacion,
          diasPlazo: p.diasPlazo,
          requiereArchivo: p.requiereArchivo,
          requiereConformidad: p.requiereConformidad,
        })),
      ),
    )
    if (pdf) fd.append("pdf", pdf)
    else if (conservarPdf) fd.append("conservarPdf", "true")
    for (const f of formatos) fd.append("formatos", f)
    if (conservarFormatos) fd.append("conservarFormatos", "true")

    const t = toast.loading("Guardando la nueva versión…")
    try {
      const nueva = await crear({ id: base.id, data: fd }).unwrap()
      toast.success(`Versión ${nueva.version} guardada.`, { id: t })
      onCreated(nueva.id)
    } catch (error) {
      toast.error(mensajeError(error), { id: t })
    }
  }

  const inputClaseArchivo =
    "block w-full cursor-pointer rounded-[10px] border border-dashed border-[#C9CDD8] bg-[#F8F9FB] p-3 text-sm text-brand-slate file:mr-3 file:rounded-[8px] file:border-0 file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-ink file:shadow-[0_1px_2px_rgba(16,24,40,.08)] hover:border-[rgb(167_17_0/0.35)]"

  return (
    <form onSubmit={onSubmit} className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-24">
      <PageHeader
        icon={<GitBranchPlusIcon />}
        title={`Nueva versión de ${base.codigo}`}
        description={`Parte de la versión ${base.version}. Revisa y cambia lo que necesites: nada se guarda hasta que pulses «Guardar versión».`}
      />

      {/* 1. Versión */}
      <SectionCard title="Versión" description="Número y motivo del cambio.">
        <div className="grid gap-4 md:grid-cols-[200px_1fr]">
          <div className="grid gap-1.5 self-start">
            <label htmlFor="nv-version" className="text-[0.84rem] font-[650] text-brand-ink">Número *</label>
            <Input id="nv-version" value={version} maxLength={20} required onChange={(e) => setVersion(e.target.value)} aria-invalid={versionRepetida || undefined} />
            {versionRepetida
              ? <p className="text-xs text-destructive">Esa versión ya existe.</p>
              : <p className="text-xs text-brand-slate">Existentes: {existentes.join(", ") || base.version}</p>}
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="nv-motivo" className="text-[0.84rem] font-[650] text-brand-ink">Qué cambió <span className="font-normal text-brand-slate">(opcional)</span></label>
            <Textarea id="nv-motivo" rows={3} maxLength={2000} value={motivo} placeholder="Ej. Se redujo el plazo del paso 2 y se actualizó el formato F-01." onChange={(e) => setMotivo(e.target.value)} />
          </div>
        </div>
      </SectionCard>

      {/* 2. Información general */}
      <SectionCard title="Información general" description="Datos copiados de la versión anterior. Puedes modificarlos.">
        <EditorCamposProcedimiento value={campos} onChange={setCampos} areas={contexto.areas} miembros={contexto.miembros} disabled={guardando} />
      </SectionCard>

      {/* 3. Actividades */}
      <SectionCard
        flush
        title={`Actividades (${pasos.length})`}
        description="Pasos del procedimiento en esta versión. Puedes agregarlos, editarlos, reordenarlos o quitarlos."
        action={puedePasos ? <Button type="button" variant="outline" className="gap-1.5" onClick={() => setDialogoPaso({ abierto: true })}><PlusIcon className="h-4 w-4" />Agregar actividad</Button> : undefined}
      >
        {pasos.length === 0 ? (
          <EmptyState title="Sin actividades" description="Agrega al menos una actividad para describir el flujo del procedimiento." />
        ) : (
          <ol>
            {pasos.map((p, i) => (
              <li key={p.clave} className="flex items-center gap-3 border-b border-[#EEF0F4] px-5 py-3 last:border-b-0">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#FBE9E7] text-xs font-bold text-brand-red-dark">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.88rem] font-semibold text-brand-ink">{p.nombre}</p>
                  <p className="truncate text-xs text-brand-slate">
                    {nombreMiembro(p.responsable ?? contexto.miembros.find((m) => m.id === p.responsableId)) || "Sin responsable"}
                    {p.descripcion ? ` · ${p.descripcion}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button type="button" size="icon-sm" variant="ghost" aria-label="Subir" disabled={i === 0} onClick={() => moverPaso(i, -1)}><ArrowUpIcon /></Button>
                  <Button type="button" size="icon-sm" variant="ghost" aria-label="Bajar" disabled={i === pasos.length - 1} onClick={() => moverPaso(i, 1)}><ArrowDownIcon /></Button>
                  <Button type="button" size="icon-sm" variant="ghost" aria-label={`Editar ${p.nombre}`} onClick={() => setDialogoPaso({ abierto: true, indice: i })}><PencilIcon /></Button>
                  <Button type="button" size="icon-sm" variant="ghost" aria-label={`Quitar ${p.nombre}`} className="text-brand-red hover:text-brand-red-dark" onClick={() => setPasos((l) => l.filter((_, k) => k !== i))}><Trash2Icon /></Button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </SectionCard>

      {/* 4. Documentos */}
      <SectionCard title="Documentos de esta versión" description="El PDF y los formatos de la versión anterior se quedan guardados en su historial.">
        {!puedeArchivos ? (
          <p className="text-sm text-brand-slate">No tienes permiso para adjuntar archivos. Podrás pedir que alguien con el permiso los suba después.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {/* PDF */}
            <div className="grid content-start gap-2">
              <p className="flex items-center gap-2 text-[0.84rem] font-[650] text-brand-ink"><FileTextIcon className="h-4 w-4 text-brand-red" />PDF del procedimiento</p>
              {pdf ? (
                <div className="flex items-center gap-2 rounded-[10px] border border-border bg-white p-3 text-sm">
                  <FileTextIcon className="h-4 w-4 shrink-0 text-brand-red" />
                  <span className="min-w-0 flex-1 truncate font-medium">{pdf.name}</span>
                  <span className="text-xs text-brand-slate">{tamano(pdf.size)}</span>
                  <Button type="button" size="icon-sm" variant="ghost" aria-label="Quitar PDF" onClick={() => setPdf(null)}><XIcon /></Button>
                </div>
              ) : (
                <input type="file" accept=".pdf" className={inputClaseArchivo} aria-label="Seleccionar PDF" onChange={(e) => { setPdf(e.target.files?.[0] ?? null); e.target.value = "" }} />
              )}
              {!pdf && base.pathPdf && (
                <label className="flex items-center gap-2 text-sm text-brand-ink">
                  <input type="checkbox" className="size-4 accent-[#A71100]" checked={conservarPdf} onChange={(e) => setConservarPdf(e.target.checked)} />
                  Usar el mismo PDF de la versión {base.version}
                </label>
              )}
            </div>

            {/* Formatos */}
            <div className="grid content-start gap-2">
              <p className="flex items-center gap-2 text-[0.84rem] font-[650] text-brand-ink"><PaperclipIcon className="h-4 w-4 text-brand-red" />Formatos <span className="font-normal text-brand-slate">(PDF, Word o Excel · hasta 10)</span></p>
              {formatos.length < 10 && (
                <input
                  type="file"
                  multiple
                  accept=".pdf,.docx,.xlsx"
                  className={inputClaseArchivo}
                  aria-label="Seleccionar formatos"
                  onChange={(e) => { const nuevos = Array.from(e.target.files ?? []); setFormatos((l) => [...l, ...nuevos].slice(0, 10)); e.target.value = "" }}
                />
              )}
              {formatos.map((f, i) => (
                <div key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-[10px] border border-border bg-white px-3 py-2 text-sm">
                  <PaperclipIcon className="h-4 w-4 shrink-0 text-brand-slate" />
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                  <span className="text-xs text-brand-slate">{tamano(f.size)}</span>
                  <Button type="button" size="icon-sm" variant="ghost" aria-label={`Quitar ${f.name}`} onClick={() => setFormatos((l) => l.filter((_, k) => k !== i))}><XIcon /></Button>
                </div>
              ))}
              {formatosBase > 0 && (
                <label className="flex items-center gap-2 text-sm text-brand-ink">
                  <input type="checkbox" className="size-4 accent-[#A71100]" checked={conservarFormatos} onChange={(e) => setConservarFormatos(e.target.checked)} />
                  Mantener también los {formatosBase} formato(s) de la versión {base.version}
                </label>
              )}
            </div>
          </div>
        )}
      </SectionCard>

      {/* Barra de acciones fija */}
      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-2 border-t border-border bg-white/90 px-4 py-3 backdrop-blur-[8px] md:-mx-8 md:px-8">
        <p className="mr-auto hidden text-xs text-brand-slate sm:block">Nada se guarda hasta que pulses «Guardar versión».</p>
        <Button type="button" variant="outline" disabled={guardando} onClick={() => (hayCambios ? setConfirmarSalida(true) : onCancel())}>Cancelar</Button>
        <Button type="submit" disabled={guardando || versionRepetida || !version.trim()} className="gap-1.5">
          {guardando && <LoaderCircleIcon className="h-4 w-4 animate-spin" />}
          Guardar versión
        </Button>
      </div>

      <EditorPasoDialog
        open={dialogoPaso.abierto}
        onOpenChange={(abierto) => setDialogoPaso((d) => ({ ...d, abierto }))}
        initial={dialogoPaso.indice !== undefined ? pasos[dialogoPaso.indice] : undefined}
        miembros={contexto.miembros}
        onSave={guardarPaso}
      />

      <ConfirmDialog
        open={confirmarSalida}
        onOpenChange={setConfirmarSalida}
        title="¿Salir sin guardar?"
        description="Se perderán los cambios de esta nueva versión. No se creará nada."
        confirmText="Salir sin guardar"
        onConfirm={onCancel}
      />
    </form>
  )
}
