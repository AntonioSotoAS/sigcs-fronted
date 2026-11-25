import * as React from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { ChevronRightIcon, SearchIcon, XIcon } from "lucide-react"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { sentenceCase, esRutaActiva } from "@/lib/texto"

export interface NavItem {
  title: string
  url: string
  icon?: React.ReactNode
}

export interface NavGroup {
  label?: string
  items: NavItem[]
}

const itemClass = cn(
  "relative h-10 rounded-[8px] px-3 text-[0.88rem] text-white/72 hover:bg-white/7 hover:text-white",
  "[&_svg]:text-white/60 hover:[&_svg]:text-white",
  "data-active:bg-white/12 data-active:font-[650] data-active:text-white data-active:[&_svg]:text-brand-gold",
  "data-active:before:absolute data-active:before:inset-y-2 data-active:before:left-0 data-active:before:w-1 data-active:before:rounded-r-full data-active:before:bg-brand-gold data-active:before:shadow-[0_0_12px_rgba(227,166,59,.7)] data-active:before:content-['']",
  "group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-11! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:[&_svg]:size-5"
)

export function NavMain({ groups }: { groups: NavGroup[] }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [busqueda, setBusqueda] = React.useState("")
  const [abiertos, setAbiertos] = React.useState<Record<string, boolean>>({})

  const q = busqueda.trim().toLocaleLowerCase("es-PE")
  const filtrados = React.useMemo(
    () =>
      groups
        .map((g) => ({
          ...g,
          items: q ? g.items.filter((i) => i.title.toLocaleLowerCase("es-PE").includes(q)) : g.items,
        }))
        .filter((g) => g.items.length > 0),
    [groups, q]
  )

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const primero = filtrados[0]?.items[0]
      if (primero) {
        navigate(primero.url)
        setBusqueda("")
      }
    } else if (e.key === "Escape") {
      setBusqueda("")
    }
  }

  return (
    <div className="flex flex-col gap-1 pb-3">
      {/* Buscador de pantallas */}
      <div className="px-3 pt-1 pb-2 group-data-[collapsible=icon]:hidden">
        <label className="relative block">
          <span className="sr-only">Buscar pantalla</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50" />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Buscar pantalla…"
            className="h-9 w-full rounded-[10px] border border-white/10 bg-white/8 pr-8 pl-9 text-sm text-white placeholder:text-white/45 outline-none focus:border-brand-gold/60 focus:ring-3 focus:ring-brand-gold/20"
          />
          {busqueda && (
            <button
              type="button"
              aria-label="Limpiar búsqueda"
              onClick={() => setBusqueda("")}
              className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-white/60 hover:bg-white/10 hover:text-white"
            >
              <XIcon className="size-3.5" />
            </button>
          )}
        </label>
      </div>

      {filtrados.length === 0 && (
        <p className="px-5 py-2 text-sm text-white/55 group-data-[collapsible=icon]:hidden">
          Ninguna pantalla coincide. Prueba con otra palabra.
        </p>
      )}

      {filtrados.map((group, idx) => {
        const key = group.label ?? `__principal_${idx}`
        const contieneActiva = group.items.some((i) => esRutaActiva(location.pathname, i.url))
        const abierto = q ? true : !group.label ? true : abiertos[key] ?? contieneActiva

        return (
          <SidebarGroup key={key} className="px-3 py-0.5">
            {group.label && (
              <button
                type="button"
                onClick={() => setAbiertos((a) => ({ ...a, [key]: !abierto }))}
                aria-expanded={abierto}
                className={cn(
                  "flex h-8 w-full items-center gap-1 rounded-[8px] px-2 text-left text-[0.76rem] font-semibold transition-colors hover:bg-white/5 group-data-[collapsible=icon]:hidden",
                  contieneActiva ? "text-brand-gold-soft" : "text-white/50"
                )}
              >
                <span className="flex-1 truncate">{sentenceCase(group.label)}</span>
                <ChevronRightIcon className={cn("size-3.5 transition-transform", abierto && "rotate-90")} />
              </button>
            )}
            <SidebarGroupContent
              className={cn(!abierto && "hidden group-data-[collapsible=icon]:block")}
            >
              <SidebarMenu className="gap-0.5">
                {group.items.map((item) => {
                  const isActive = esRutaActiva(location.pathname, item.url)
                  const titulo = sentenceCase(item.title)
                  return (
                    <SidebarMenuItem key={item.url + item.title}>
                      <SidebarMenuButton
                        isActive={isActive}
                        tooltip={titulo}
                        render={<Link to={item.url} />}
                        className={itemClass}
                      >
                        {item.icon}
                        <span className="group-data-[collapsible=icon]:hidden">{titulo}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )
      })}
    </div>
  )
}
