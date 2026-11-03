import type { ReactNode } from 'react';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
export function GestionLayout({ title, children }: {
    title: string;
    children: ReactNode;
}) {
    return <SidebarProvider><AppSidebar /><SidebarInset><header className="flex h-16 items-center gap-3 border-b px-4"><SidebarTrigger /><h1 className="font-semibold">{title}</h1></header><main className="w-full max-w-7xl mx-auto space-y-5 p-4 md:p-6">{children}</main></SidebarInset></SidebarProvider>;
}
