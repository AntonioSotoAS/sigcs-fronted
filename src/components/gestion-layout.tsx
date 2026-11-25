import type { ReactNode } from 'react';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { AppTopbar } from '@/components/app-topbar';
import { Separator } from '@/components/ui/separator';
export function GestionLayout({ title, children }: {
    title: string;
    children: ReactNode;
}) {
    return <SidebarProvider><AppSidebar /><SidebarInset><AppTopbar><div className="flex items-center gap-2"><SidebarTrigger className="-ml-1" /><Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" /><span className="text-sm font-semibold text-brand-ink">{title}</span></div></AppTopbar><div className="w-full max-w-7xl mx-auto space-y-5 p-4 md:p-8">{children}</div></SidebarInset></SidebarProvider>;
}
