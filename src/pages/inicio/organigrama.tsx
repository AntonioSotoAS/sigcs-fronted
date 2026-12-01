import { Network, UserRound, UsersRound } from "lucide-react"
import { AppTopbar } from "@/components/app-topbar"
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { PageHeader } from "@/components/ui/page-header"
import { EmptyState } from "@/components/ui/empty-state"
import { ORGANIGRAMAS, type NodoOrganigrama } from "@/modules/sala/organigrama"
import { cn } from "@/lib/utils"

/** Código de la unidad de gestión activa (el organigrama es por unidad). */
function unidadActiva(): string | null {
  try {
    const raw = localStorage.getItem("active_unidad_gestion")
    return raw ? (JSON.parse(raw) as { codigo?: string }).codigo ?? null : null
  } catch {
    return null
  }
}

const iniciales = (nombre: string) =>
  nombre.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase()

/** Tarjeta de una unidad: cargo arriba, responsable(s) abajo. */
function Tarjeta({ nodo, compacta }: { nodo: NodoOrganigrama; compacta?: boolean }) {
  const varias = nodo.personas.length > 1
  return (
    <div className={cn(
      "relative overflow-hidden rounded-[14px] border bg-white text-left shadow-[0_8px_22px_-14px_rgba(16,24,40,.45)] transition-transform hover:-translate-y-0.5",
      // La unidad del SGC (Segunda Sala Civil) se ve más grande para que se note de quién es el organigrama
      nodo.destacado
        ? cn("border-brand-red/50 ring-2 ring-brand-red/15", compacta ? "w-[230px]" : "w-[250px]")
        : cn("border-border", compacta ? "w-[230px]" : "w-[250px]"),
    )}>
      <div className={cn("flex items-center gap-3 text-white",
        nodo.destacado ? "bg-gradient-to-br from-brand-red to-brand-red-dark px-3.5 py-3" : "bg-gradient-to-br from-[#1E4E79] to-[#163A5C] px-3.5 py-3")}>
        <span className={cn("grid shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/30", "size-10")}>
          {varias ? <UsersRound className="size-5" /> : <span className="text-sm font-bold">{iniciales(nodo.personas[0] ?? "?")}</span>}
        </span>
        <div className="min-w-0">
          <p className={cn("font-semibold leading-snug", "text-[13px]")}>{nodo.cargo}</p>
        </div>
      </div>
      <ul className="space-y-1 px-3.5 py-2.5">
        {nodo.personas.map((p) => (
          <li key={p} className={cn("flex items-center gap-1.5 font-medium text-brand-ink", "text-[12.5px]")}>
            <UserRound className={cn("shrink-0", "size-3.5 text-brand-slate")} />{p}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Dependencias en columna, con línea a la izquierda (como en el organigrama oficial). */
function Rama({ nodos }: { nodos: NodoOrganigrama[] }) {
  return (
    <ul className="org-rama ml-6 mt-3 space-y-3 border-l-2 border-[#1E4E79]/40 pl-6">
      {nodos.map((n) => (
        <li key={n.id} className="relative before:absolute before:top-8 before:-left-6 before:h-0.5 before:w-6 before:bg-[#1E4E79]/40">
          <Tarjeta nodo={n} compacta />
          {n.hijos?.length ? <Rama nodos={n.hijos} /> : null}
        </li>
      ))}
    </ul>
  )
}

const Conector = () => <div className="mx-auto h-8 w-0.5 bg-[#1E4E79]/40" />

export function OrganigramaPage() {
  const codigo = unidadActiva() ?? "UG-SALA-02"
  const org = ORGANIGRAMAS[codigo]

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
                <BreadcrumbItem><BreadcrumbPage>Organigrama</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </AppTopbar>

        <div className="flex flex-1 flex-col gap-6 p-4 md:p-8">
          <PageHeader icon={<Network />} title="Organigrama" description="Estructura organizacional de la unidad de gestión." />

          {!org ? (
            <EmptyState icon={<Network />} title="Sin organigrama" description="Esta unidad de gestión aún no tiene organigrama." />
          ) : (
            <div className="overflow-x-auto rounded-[16px] border bg-[radial-gradient(circle_at_1px_1px,#E5E7EB_1px,transparent_0)] [background-size:22px_22px] p-6 md:p-10">
              {/* Título grande: de qué unidad de gestión es el organigrama */}
              <div className="mb-10 text-center">
                <p className="text-xs font-bold tracking-[0.2em] text-brand-slate uppercase">Organigrama de la unidad de gestión</p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-ink md:text-4xl">
                  {org.titulo.split("·")[0].trim()}
                  {org.titulo.includes("·") && (
                    <>
                      <span className="mx-3 text-brand-red">·</span>
                      <span className="text-brand-red">{org.titulo.split("·").slice(1).join("·").trim()}</span>
                    </>
                  )}
                </h2>
                <div className="mx-auto mt-4 h-1 w-24 rounded-full bg-gradient-to-r from-brand-red to-brand-gold" />
              </div>

              <div className="mx-auto w-max min-w-full">
                {/* Nivel 1: Presidencia + staff (Coordinación del SGC) */}
                <div className="relative flex justify-center">
                  <Tarjeta nodo={org.raiz} />
                  {org.raiz.staff && (
                    <div className="absolute top-1/2 left-1/2 flex -translate-y-1/2 items-center pl-[125px]">
                      <div className="h-0.5 w-16 bg-[#1E4E79]/40" />
                      <span className="-ml-1 size-0 border-y-[6px] border-l-[8px] border-y-transparent border-l-[#1E4E79]/60" />
                      <div className="ml-1"><Tarjeta nodo={org.raiz.staff} /></div>
                    </div>
                  )}
                </div>

                {org.raiz.hijos?.map((nivel2) => (
                  <div key={nivel2.id}>
                    <Conector />
                    {/* Nivel 2: Gerencia */}
                    <div className="flex justify-center"><Tarjeta nodo={nivel2} /></div>
                    {nivel2.hijos?.length ? (
                      <>
                        <Conector />
                        {/* Nivel 3: unidades en fila, cada una con sus dependencias en columna */}
                        <div className="flex justify-center gap-8">
                          {nivel2.hijos.map((n3, i, arr) => (
                            <div key={n3.id} className="relative pt-8">
                              {/* línea horizontal que une las columnas */}
                              <span className={cn("absolute top-0 h-0.5 bg-[#1E4E79]/40",
                                arr.length === 1 ? "hidden" : i === 0 ? "left-1/2 -right-4" : i === arr.length - 1 ? "-left-4 right-1/2" : "-left-4 -right-4")} />
                              <span className="absolute top-0 left-1/2 h-8 w-0.5 -translate-x-1/2 bg-[#1E4E79]/40" />
                              <Tarjeta nodo={n3} />
                              {n3.hijos?.length ? <Rama nodos={n3.hijos} /> : null}
                            </div>
                          ))}
                        </div>
                      </>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
