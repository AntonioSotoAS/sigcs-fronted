import { useSearchParams } from "react-router-dom"
import {
  BookOpenIcon,
  ChevronRightIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  ScaleIcon,
} from "lucide-react"
import { AppTopbar } from "@/components/app-topbar"
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { DashboardOverview } from "@/components/dashboard-overview"
import { DOCUMENTACION_SALA, DOC_INICIAL, type DocSala } from "@/modules/sala/documentacion"
import { cn } from "@/lib/utils"

const todos = DOCUMENTACION_SALA.flatMap((s) => s.documentos.map((d) => ({ ...d, seccion: s })))

function Presentacion({ abrir }: { abrir: (id: string) => void }) {
  return (
    <article className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-brand-red">Corte Superior de Justicia del Santa</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-brand-ink">Segunda Sala Civil</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Documentación del sistema de gestión de calidad (ISO 9001) de la Segunda Sala Civil. Aquí encontrarás el contexto
          de la organización y los documentos de referencia del SGC. Usa el índice de la izquierda para navegar.
        </p>
      </div>
      {DOCUMENTACION_SALA.filter((s) => s.id !== "inicio").map((s) => (
        <section key={s.id} className="space-y-2">
          <h2 className="text-lg font-bold text-brand-ink">{s.titulo}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {s.documentos.map((d) => (
              <button key={d.id} type="button" onClick={() => abrir(d.id)}
                className="group flex items-start gap-3 rounded-[12px] border bg-white p-4 text-left transition-colors hover:border-brand-red/40 hover:bg-red-50/40">
                <span className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-red-50 text-brand-red"><FileTextIcon className="size-4" /></span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1 font-semibold text-brand-ink">{d.titulo}<ChevronRightIcon className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" /></span>
                  {d.descripcion && <span className="mt-0.5 block text-xs text-muted-foreground">{d.descripcion}</span>}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </article>
  )
}

function VisorPdf({ doc }: { doc: DocSala & { seccion: { titulo: string } } }) {
  const nombre = doc.pdf!.split("/").pop()
  return (
    <div className="flex h-full min-h-[70vh] flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-muted-foreground">{doc.seccion.titulo}</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-brand-ink">{doc.titulo}</h1>
          {doc.descripcion && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{doc.descripcion}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" render={<a href={doc.pdf} target="_blank" rel="noreferrer" />}>
            <ExternalLinkIcon className="size-3.5" />Abrir
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" render={<a href={doc.pdf} download={nombre} />}>
            <DownloadIcon className="size-3.5" />Descargar
          </Button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden rounded-[12px] border bg-zinc-100">
        <iframe key={doc.pdf} src={`${doc.pdf}#view=FitH`} title={doc.titulo} className="h-full min-h-[70vh] w-full border-0" />
      </div>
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

        <div className="flex flex-1 flex-col md:flex-row">
          {/* Índice */}
          <nav className="shrink-0 border-b bg-white/70 p-4 md:sticky md:top-0 md:h-[calc(100svh-4rem)] md:w-64 md:overflow-y-auto md:border-r md:border-b-0 md:p-5">
            <div className="mb-4 flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-[9px] bg-brand-red text-white"><ScaleIcon className="size-4" /></span>
              <div className="leading-tight">
                <p className="text-sm font-extrabold text-brand-ink">Segunda Sala Civil</p>
                <p className="text-[11px] text-muted-foreground">Documentación del SGC</p>
              </div>
            </div>
            <div className="space-y-4">
              {DOCUMENTACION_SALA.map((s) => (
                <div key={s.id}>
                  <p className="mb-1 px-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{s.titulo}</p>
                  <ul className="space-y-0.5 border-l border-border pl-1">
                    {s.documentos.map((d) => {
                      const activo = d.id === actual.id
                      const Icono = d.tipo === "panel" ? LayoutDashboardIcon : d.tipo === "presentacion" ? BookOpenIcon : FileTextIcon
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
          <main className="min-w-0 flex-1 p-4 md:p-8">
            {actual.tipo === "presentacion" ? <Presentacion abrir={abrir} />
              : actual.tipo === "panel" ? <DashboardOverview />
                : actual.pdf ? <VisorPdf doc={actual} /> : null}
          </main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
