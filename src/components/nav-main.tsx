import * as React from "react"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { Link, useLocation } from "react-router-dom"

export interface NavItem {
  title: string
  url: string
  icon?: React.ReactNode
}

export interface NavGroup {
  label?: string
  items: NavItem[]
}

export function NavMain({ groups }: { groups: NavGroup[] }) {
  const location = useLocation()

  return (
    <div className="space-y-3 py-1">
      {groups.map((group, idx) => (
        <SidebarGroup key={idx} className="py-1">
          {group.label && (
            <SidebarGroupLabel className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground/80 px-2 py-1 mb-1">
              {group.label}
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => {
                const isActive =
                  location.pathname === item.url ||
                  (item.url !== "/inicio" && location.pathname.startsWith(item.url))

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.title}
                      render={<Link to={item.url} />}
                      className={isActive ? "bg-red-50 text-red-700 font-bold border-l-2 border-red-700" : ""}
                    >
                      {item.icon}
                      <span className="text-sm font-medium">{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </div>
  )
}
