import { skipToken } from '@reduxjs/toolkit/query';
import { Link } from 'react-router-dom';
import {
    ArrowRightIcon, FileTextIcon, LibraryBigIcon, LayoutDashboardIcon, FilePlus2Icon,
    WorkflowIcon, KeyRoundIcon, BadgeCheckIcon, UsersIcon, LayoutGridIcon, RotateCwIcon,
} from 'lucide-react';
import { useGetDocumentosQuery } from '@/modules/documento/api/documentoApi';
import { useGetProcedimientosQuery } from '@/modules/procedimiento/api/procedimientoApi';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import { useAppSelector } from '@/store/hooks';
import { esSuperadmin } from '@/modules/auth/utils/es-superadmin';
import { DocumentoDescargaButton } from '@/components/documentos/DocumentoDescargaButton';
import { ManualGestionPanel } from '@/components/manual-gestion-panel';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from '@/components/ui/stat-card';
import { kpiColors } from '@/lib/texto';
import { SectionCard } from '@/components/ui/section-card';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';

const linkVerTodo = 'inline-flex items-center gap-1 text-sm font-semibold text-brand-red hover:text-brand-red-dark';
const filaLista = 'flex items-center justify-between gap-3 border-b border-[#EEF0F4] px-5 py-3 last:border-b-0';

function Codigo({ children }: { children: React.ReactNode }) {
    return <span className="shrink-0 font-mono text-[0.78rem] font-semibold text-brand-slate whitespace-nowrap">{children}</span>;
}

function ErrorConsulta({ onRetry }: { onRetry: () => void }) {
    return <EmptyState title="No se pudo cargar la información" description="Revisa tu conexión y vuelve a intentarlo." action={<Button variant="outline" onClick={onRetry}><RotateCwIcon />Reintentar</Button>} />;
}

export function DashboardOverview() {
    const { gestionId, tienePermiso } = usePermisosGestion();
    const user = useAppSelector(s => s.auth.user);
    const docs = useGetDocumentosQuery(gestionId && tienePermiso('documentos.leer') ? { unidadGestionId: gestionId, page: 1, limit: 5 } : skipToken);
    const procs = useGetProcedimientosQuery(gestionId && tienePermiso('procedimientos.leer') ? { unidadGestionId: gestionId, soloPrincipales: true, page: 1, limit: 5 } : skipToken);
    const items = docs.currentData ? (Array.isArray(docs.currentData) ? docs.currentData : docs.currentData.items) : [];
    const ps = procs.currentData?.items || [];
    const superadmin = esSuperadmin(user);

    const accesos = [
        tienePermiso('documentos.crear') && { to: '/inicio/documentos/nuevo', label: 'Registrar documento', icon: <FilePlus2Icon /> },
        tienePermiso('procedimientos.crear') && { to: '/inicio/procesos/nuevo', label: 'Crear procedimiento', icon: <WorkflowIcon /> },
        (tienePermiso('gestion.roles.administrar') || tienePermiso('gestion.miembros.administrar')) && { to: '/inicio/roles-vista', label: 'Accesos de esta gestión', icon: <KeyRoundIcon /> },
        superadmin && { to: '/inicio/unidades-gestion', label: 'Gestionar unidades', icon: <BadgeCheckIcon /> },
        superadmin && { to: '/inicio/usuarios', label: 'Usuarios globales', icon: <UsersIcon /> },
        superadmin && { to: '/inicio/vistas-modulo', label: 'Catálogo de vistas', icon: <LayoutGridIcon /> },
    ].filter(Boolean) as { to: string; label: string; icon: React.ReactNode }[];

    return <div>
        <PageHeader
            icon={<LayoutDashboardIcon />}
            title="Panel principal"
            description={gestionId ? 'Resumen de la unidad de gestión activa.' : 'Consola de administración global.'}
        />

        {(tienePermiso('documentos.leer') || tienePermiso('procedimientos.leer')) && (
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {tienePermiso('documentos.leer') && <StatCard title="Documentos" value={docs.isError ? '—' : docs.currentData?.total ?? 0} loading={docs.isFetching && !docs.currentData} icon={<FileTextIcon />} color={kpiColors.total} subtitle="Registrados en la gestión" />}
                {tienePermiso('procedimientos.leer') && <StatCard title="Procedimientos" value={procs.isError ? '—' : procs.currentData?.total ?? 0} loading={procs.isFetching && !procs.currentData} icon={<LibraryBigIcon />} color={kpiColors.marca} subtitle="En la biblioteca" />}
            </div>
        )}

        <div className="mb-6 grid gap-4 lg:grid-cols-2">
            {tienePermiso('documentos.leer') && (
                <SectionCard flush title="Documentos recientes" description="Últimos documentos registrados." action={<Link className={linkVerTodo} to="/inicio/documentos">Ver todos<ArrowRightIcon className="size-4" /></Link>}>
                    {docs.isError ? <ErrorConsulta onRetry={() => void docs.refetch()} />
                        : items.length === 0 && !docs.isFetching ? <EmptyState icon={<FileTextIcon />} title="Aún no hay documentos" description="Registra el primer documento desde «Registrar documento»." />
                            : items.map(d => <div key={d.id} className={filaLista}>
                                <div className="flex min-w-0 items-center gap-3"><Codigo>{d.codigo}</Codigo><span className="truncate text-[0.86rem] text-brand-ink">{d.nombre}</span></div>
                                {!!d.pathArchivos?.length && <DocumentoDescargaButton documentoId={d.id} indice={0} nombre={d.pathArchivos[0].split('/').pop() || 'documento'} />}
                            </div>)}
                </SectionCard>
            )}
            {tienePermiso('procedimientos.leer') && (
                <SectionCard flush title="Procedimientos" description="Últimos procedimientos de la biblioteca." action={<Link className={linkVerTodo} to="/inicio/procesos">Abrir biblioteca<ArrowRightIcon className="size-4" /></Link>}>
                    {procs.isError ? <ErrorConsulta onRetry={() => void procs.refetch()} />
                        : ps.length === 0 && !procs.isFetching ? <EmptyState icon={<LibraryBigIcon />} title="Aún no hay procedimientos" description="Crea el primero desde «Crear procedimiento»." />
                            : ps.map((p: { id: number; codigo: string; nombre: string; }) => <Link key={p.id} to={`/inicio/procesos/detalle/${p.id}`} className={`${filaLista} transition-colors hover:bg-[rgb(167_17_0/0.035)]`}>
                                <div className="flex min-w-0 items-center gap-3"><Codigo>{p.codigo}</Codigo><span className="truncate text-[0.86rem] text-brand-ink">{p.nombre}</span></div>
                                <ArrowRightIcon className="size-4 shrink-0 text-brand-slate" />
                            </Link>)}
                </SectionCard>
            )}
        </div>

        {accesos.length > 0 && (
            <SectionCard title="Accesos rápidos" className="mb-6">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {accesos.map(a => <Link key={a.to} to={a.to} className="group flex items-center gap-3 rounded-[12px] border border-border bg-white p-3 transition-colors hover:border-[rgb(167_17_0/0.35)] hover:bg-[rgb(167_17_0/0.035)] focus-visible:ring-3 focus-visible:ring-[rgb(167_17_0/0.25)] focus-visible:outline-none">
                        <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[#FBE9E7] text-brand-red [&_svg]:size-[18px]">{a.icon}</span>
                        <span className="flex-1 text-sm font-semibold text-brand-ink">{a.label}</span>
                        <ArrowRightIcon className="size-4 text-brand-slate transition-transform group-hover:translate-x-0.5" />
                    </Link>)}
                </div>
            </SectionCard>
        )}

        <ManualGestionPanel />
    </div>;
}
