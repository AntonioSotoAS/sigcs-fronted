import { useSearchParams } from "react-router-dom"
import {
  BookOpenIcon,
  ChevronRightIcon,
  ClockIcon,
  FileTextIcon,
  PlayIcon,
  ScaleIcon,
} from "lucide-react"
import { AppTopbar } from "@/components/app-topbar"
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { VisorDocumentoProtegido } from "@/components/sala/VisorDocumentoProtegido"
import { useAppSelector } from "@/store/hooks"
import { esSuperadmin } from "@/modules/auth/utils/es-superadmin"
import { usePermisosGestion } from "@/modules/acceso-gestion/hooks/use-permisos-gestion"
import { DOCUMENTACION_SALA, DOC_INICIAL, type DocSala } from "@/modules/sala/documentacion"
import { cn } from "@/lib/utils"

const todos = DOCUMENTACION_SALA.flatMap((s) => s.documentos.map((d) => ({ ...d, seccion: s })))
const TUTORIAL = todos.find((d) => d.tipo === "video")

/** Tarjeta destacada que invita a ver el video tutorial. */
function TarjetaTutorial({ abrir }: { abrir: (id: string) => void }) {
  if (!TUTORIAL) return null
  return (
    <button type="button" onClick={() => abrir(TUTORIAL.id)}
      className="group flex w-full flex-col overflow-hidden rounded-[16px] border bg-gradient-to-br from-[#7a0c00] via-brand-red to-[#c2410c] text-left text-white shadow-[0_8px_24px_-12px_rgba(167,17,0,.6)] transition-transform hover:-translate-y-0.5 sm:flex-row">
      <div className="relative aspect-video shrink-0 sm:w-72">
        {TUTORIAL.portada && <img src={TUTORIAL.portada} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />}
        <div className="absolute inset-0 grid place-items-center bg-black/20 transition-colors group-hover:bg-black/10">
          <span className="grid size-14 place-items-center rounded-full bg-white/95 text-brand-red shadow-lg transition-transform group-hover:scale-110">
            <PlayIcon className="ml-1 size-6 fill-current" />
          </span>
        </div>
        {TUTORIAL.duracion && (
          <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold">{TUTORIAL.duracion}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-center gap-1.5 p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-white/70">¿Primera vez en el SIGCS?</p>
        <p className="text-xl font-extrabold leading-tight">Mira el video tutorial</p>
        <p className="text-sm text-white/85">{TUTORIAL.descripcion}</p>
        <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold">Ver ahora <ChevronRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
      </div>
    </button>
  )
}

/** Reproductor del video tutorial. */
function VisorVideo({ doc }: { doc: DocSala & { seccion: { titulo: string } } }) {
  return (
    <article className="max-w-5xl space-y-4">
      <div>
        <p className="text-xs font-semibold text-muted-foreground">{doc.seccion.titulo}</p>
        <h1 className="flex flex-wrap items-center gap-3 text-2xl font-extrabold tracking-tight text-brand-ink">
          {doc.titulo}
          {doc.duracion && <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-brand-red"><ClockIcon className="size-3.5" />{doc.duracion} min</span>}
        </h1>
        {doc.descripcion && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{doc.descripcion}</p>}
      </div>
      <div className="overflow-hidden rounded-[16px] border bg-black shadow-[0_16px_40px_-16px_rgba(16,24,40,.45)]">
        <video key={doc.video} src={doc.video} poster={doc.portada} controls preload="metadata" playsInline
          controlsList="nodownload" onContextMenu={(e) => e.preventDefault()}
          className="aspect-video w-full bg-black" />
      </div>
      <p className="text-xs text-muted-foreground">Consejo: usa el botón de pantalla completa del reproductor para verlo mejor.</p>
    </article>
  )
}

function Presentacion({ abrir }: { abrir: (id: string) => void }) {
  return (
    <article className="max-w-5xl space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-brand-red">Corte Superior de Justicia del Santa</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-brand-ink">Segunda Sala Civil</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Documentación del sistema de gestión de calidad de la Segunda Sala Civil, ordenada según la norma ISO 9001.
          Elige un tema para ver sus documentos.
        </p>
      </div>
      <TarjetaTutorial abrir={abrir} />
      <div className="grid gap-3 sm:grid-cols-2">
        {DOCUMENTACION_SALA.filter((s) => s.id !== "inicio").map((s) => (
          <section key={s.id} className="flex h-64 flex-col rounded-[14px] border bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,.04)]">
            <h2 className="mb-2.5 flex shrink-0 items-baseline justify-between gap-2 text-[15px] font-bold leading-snug text-brand-ink">{s.titulo}<span className="text-[11px] font-semibold text-muted-foreground">{s.documentos.length}</span></h2>
            <ul className="-mr-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-2">
              {s.documentos.map((d) => (
                <li key={d.id}>
                  <button type="button" onClick={() => abrir(d.id)} title={d.descripcion}
                    className="group flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left text-[13px] text-foreground/80 transition-colors hover:bg-red-50/60 hover:text-brand-red">
                    <FileTextIcon className="size-3.5 shrink-0 text-brand-red/70" />
                    <span className="min-w-0 flex-1 truncate">{d.titulo}</span>
                    <ChevronRightIcon className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </article>
  )
}

/** Solo el superadmin y el coordinador del SGC pueden descargar la documentación. */
function usePuedeDescargarDocumentacion() {
  const usuario = useAppSelector((state) => state.auth.user)
  const { acceso } = usePermisosGestion()
  return esSuperadmin(usuario) || !!acceso?.roles.some((r) => r.codigo === "COORDINADOR_SGC")
}

function VisorPdf({ doc }: { doc: DocSala & { seccion: { titulo: string } } }) {
  const puedeDescargar = usePuedeDescargarDocumentacion()
  return (
    <div className="flex h-full min-h-[70vh] flex-col gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-muted-foreground">{doc.seccion.titulo}</p>
        <h1 className="text-2xl font-extrabold tracking-tight text-brand-ink">{doc.titulo}</h1>
        {doc.descripcion && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{doc.descripcion}</p>}
      </div>
      <VisorDocumentoProtegido url={doc.pdf!} titulo={doc.titulo} permitirDescarga={puedeDescargar} />
    </div>
  )
}

/** Inicio: documentación de la Segunda Sala Civil con índice lateral (estilo documentación). */
export function Dashboard() {
  const [params, setParams] = useSearchParams()
  const actualId = params.get("doc") ?? DOC_INICIAL
  const actual = todos.find((d) => d.id === actualId) ?? todos[0]
  const abrir = (id: string) => setParams(id === DOC_INICIAL ? {} : { doc: id })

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
                <BreadcrumbItem className="hidden md:block">Inicio</BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem><BreadcrumbPage>{actual.titulo}</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </AppTopbar>

        <div className="flex flex-1 flex-col md:h-[calc(100svh-4rem)] md:flex-row md:overflow-hidden">
          {/* Índice */}
          <nav className="shrink-0 border-b bg-white/70 p-4 md:h-full md:w-72 md:overflow-y-auto md:border-r md:border-b-0 md:p-5">
            <div className="mb-4 flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-[9px] bg-brand-red text-white"><ScaleIcon className="size-4" /></span>
              <div className="leading-tight">
                <p className="text-sm font-extrabold text-brand-ink">Segunda Sala Civil</p>
                <p className="text-[11px] text-muted-foreground">Documentación del SGC</p>
              </div>
            </div>
            <div className="space-y-3.5">
              {DOCUMENTACION_SALA.map((s) => (
                <div key={s.id}>
                  <p className="mb-1 px-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{s.titulo}</p>
                  <ul className="space-y-0.5 border-l border-border pl-1">
                    {s.documentos.map((d) => {
                      const activo = d.id === actual.id
                      const Icono = d.tipo === "presentacion" ? BookOpenIcon : d.tipo === "video" ? PlayIcon : FileTextIcon
                      return (
                        <li key={d.id}>
                          <button type="button" onClick={() => abrir(d.id)}
                            className={cn("-ml-px flex w-full items-center gap-2 border-l-2 px-2.5 py-1.5 text-left text-[13px] transition-colors",
                              activo ? "border-brand-red bg-red-50/60 font-semibold text-brand-red" : "border-transparent text-foreground/80 hover:border-border hover:text-brand-ink")}>
                            <Icono className="size-3.5 shrink-0" />
                            <span className="truncate">{d.titulo}</span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </nav>

          {/* Contenido */}
          <main className="min-w-0 flex-1 p-4 md:h-full md:overflow-y-auto md:p-8">
            {actual.tipo === "presentacion" ? <Presentacion abrir={abrir} />
              : actual.tipo === "video" ? <VisorVideo doc={actual} />
                : actual.pdf ? <VisorPdf doc={actual} /> : null}
          </main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
