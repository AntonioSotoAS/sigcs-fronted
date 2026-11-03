import { skipToken } from '@reduxjs/toolkit/query';
import { Link } from 'react-router-dom';
import { useGetDocumentosQuery } from '@/modules/documento/api/documentoApi';
import { useGetProcedimientosQuery } from '@/modules/procedimiento/api/procedimientoApi';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import { useAppSelector } from '@/store/hooks';
import { esSuperadmin } from '@/modules/auth/utils/es-superadmin';
import { DocumentoDescargaButton } from '@/components/documentos/DocumentoDescargaButton';
import { ManualGestionPanel } from '@/components/manual-gestion-panel';
export function DashboardOverview() {
    const { gestionId, tienePermiso } = usePermisosGestion();
    const user = useAppSelector(s => s.auth.user);
    const docs = useGetDocumentosQuery(gestionId && tienePermiso('documentos.leer') ? { unidadGestionId: gestionId, page: 1, limit: 5 } : skipToken);
    const procs = useGetProcedimientosQuery(gestionId && tienePermiso('procedimientos.leer') ? { unidadGestionId: gestionId, page: 1, limit: 5 } : skipToken);
    const items = docs.currentData ? (Array.isArray(docs.currentData) ? docs.currentData : docs.currentData.items) : [];
    const ps = procs.currentData?.items || [];
    return <div className="space-y-6"><div className="rounded-2xl bg-red-800 p-6 text-white"><h1 className="text-2xl font-bold">Sistema Integrado de Gestión de Calidad</h1><p className="mt-2">{gestionId ? 'Información de la gestión activa' : 'Consola de administración global'}</p></div>
 <div className="grid md:grid-cols-2 gap-4">
 {tienePermiso('documentos.leer') && <section className="border rounded-xl p-5 space-y-3"><h2 className="font-bold">Documentos · {docs.isError ? 'No disponible' : docs.currentData?.total ?? '…'}</h2>{docs.isError ? <button onClick={() => void docs.refetch()}>Reintentar consulta</button> : items.map(d => <div key={d.id} className="flex justify-between gap-2 border-b py-2"><span>{d.codigo} · {d.nombre}</span>{!!d.pathArchivos?.length && <DocumentoDescargaButton documentoId={d.id} indice={0} nombre={d.pathArchivos[0].split('/').pop() || 'documento'}/>}</div>)}<Link className="underline block" to="/inicio/documentos">Ver todos los documentos</Link></section>}
 {tienePermiso('procedimientos.leer') && <section className="border rounded-xl p-5 space-y-3"><h2 className="font-bold">Procedimientos · {procs.isError ? 'No disponible' : procs.currentData?.total ?? '…'}</h2>{procs.isError ? <button onClick={() => void procs.refetch()}>Reintentar consulta</button> : ps.map((p: {
        id: number;
        codigo: string;
        nombre: string;
    }) => <Link className="block border-b py-2" key={p.id} to={`/inicio/procesos/detalle/${p.id}`}>{p.codigo} · {p.nombre}</Link>)}<Link className="underline block" to="/inicio/procesos">Abrir biblioteca completa</Link></section>}
 </div><ManualGestionPanel />
 <div className="flex flex-wrap gap-4">{tienePermiso('documentos.crear') && <Link className="underline" to="/inicio/documentos/nuevo">Registrar documento</Link>}{tienePermiso('procedimientos.crear') && <Link className="underline" to="/inicio/procesos/nuevo">Crear procedimiento</Link>}{(tienePermiso('gestion.roles.administrar') || tienePermiso('gestion.miembros.administrar')) && <Link className="underline" to="/inicio/roles-vista">Administrar accesos de esta gestión</Link>}
 {esSuperadmin(user) && <><Link className="underline" to="/inicio/unidades-gestion">Gestionar unidades</Link><Link className="underline" to="/inicio/usuarios">Usuarios globales</Link><Link className="underline" to="/inicio/vistas-modulo">Catálogo de vistas</Link></>}</div></div>;
}
