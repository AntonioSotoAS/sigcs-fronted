import { PageHeader } from "@/components/ui/page-header"
import { KeyRoundIcon } from "lucide-react"
import { useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { GestionLayout } from '@/components/gestion-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import * as api from '@/modules/acceso-gestion/api/administracionGestionApi';
import { errorMensaje } from '@/modules/archivos/archivoLogic';
import toast from 'react-hot-toast';
import { SelectBuscable } from '@/components/ui/select-buscable';
import { useGetUsuariosQuery } from '@/modules/usuario/api/usuarioApi';
import { SelectNativo } from "@/components/ui/select-nativo"
function Seleccion({ title, opciones, inicial, onSave }: {
    title: string;
    opciones: api.OpcionAcceso[];
    inicial: number[];
    onSave: (ids: number[]) => Promise<unknown>;
}) {
    const [ids, setIds] = useState(inicial);
    const [busy, setBusy] = useState(false);
    const [search, setSearch] = useState('');
    const visibles = opciones.filter(p => `${p.codigo} ${p.nombre}`.toLowerCase().includes(search.toLowerCase()));
    const fuera = ids.filter(id => !opciones.some(o => o.id === id));
    return <section className="space-y-3 rounded-[14px] border bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.04)]"><h2 className="text-[1.02rem] font-bold text-brand-ink">{title}</h2><Input placeholder="Buscar…" value={search} onChange={e => setSearch(e.target.value)}/>
 <p className="text-xs text-muted-foreground">{ids.length} seleccionados. Guardar sustituye la asignación completa de este rol.</p>
 {!!fuera.length && <p role="alert" className="text-sm">Hay asignaciones fuera de tu catálogo disponible. Se conservan; el servidor validará si puedes modificar este rol.</p>}
 <div className="grid gap-2 md:grid-cols-2 max-h-80 overflow-auto">{visibles.map(o => <label key={o.id} className="flex gap-2 border rounded p-2 text-sm"><input type="checkbox" disabled={busy || (o.activo === false && !ids.includes(o.id))} checked={ids.includes(o.id)} onChange={e => setIds(v => e.target.checked ? [...v, o.id] : v.filter(id => id !== o.id))}/><span>{o.nombre}<small className="block text-muted-foreground">{o.codigo || o.url}</small></span></label>)}</div>
 <Button disabled={busy} onClick={async () => { setBusy(true); try {
        await onSave(ids);
        toast.success('Asignación guardada');
        window.dispatchEvent(new Event('sigcs:permissions-updated'));
    }
    catch (e) {
        toast.error(errorMensaje(e));
    }
    finally {
        setBusy(false);
    } }}>Guardar {title.toLowerCase()}</Button></section>;
}
function ConfigurarRol({ gestionId, rol }: {
    gestionId: number;
    rol: api.RolGestion;
}) {
    const permisos = api.useAdminPermisosDisponiblesQuery(gestionId);
    const vistas = api.useAdminVistasDisponiblesQuery(gestionId);
    const asignadas = api.useAdminVistasRolQuery({ gestionId, rolId: rol.id });
    const [saveP] = api.useAdminAsignarPermisosMutation();
    const [saveV] = api.useAdminAsignarVistasMutation();
    const [edit] = api.useAdminEditarRolMutation();
    const [deactivate] = api.useAdminDesactivarRolMutation();
    const [nombre, setNombre] = useState(rol.nombre);
    const [descripcion, setDescripcion] = useState(rol.descripcion || '');
    const [busy, setBusy] = useState(false);
    async function run(fn: () => Promise<unknown>) { setBusy(true); try {
        await fn();
        toast.success('Rol actualizado');
    }
    catch (e) {
        toast.error(errorMensaje(e));
    }
    finally {
        setBusy(false);
    } }
    return <div className="space-y-4"><div className="space-y-3 rounded-[14px] border bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.04)]"><h2 className="text-[1.02rem] font-bold text-brand-ink">{rol.codigo} · {rol.activo ? 'Activo' : 'Inactivo'}</h2><Input value={nombre} maxLength={150} onChange={e => setNombre(e.target.value)}/><Input value={descripcion} maxLength={2000} placeholder="Descripción" onChange={e => setDescripcion(e.target.value)}/><div className="flex gap-2"><Button disabled={busy || !rol.activo || !nombre.trim()} onClick={() => void run(() => edit({ gestionId, rolId: rol.id, nombre: nombre.trim(), descripcion }).unwrap())}>Actualizar rol</Button><Button variant="outline" disabled={busy || !rol.activo} onClick={() => { if (window.confirm('¿Desactivar este rol en la gestión?'))
        void run(() => deactivate({ gestionId, rolId: rol.id }).unwrap()); }}>Desactivar</Button></div></div>
 {(permisos.isError || vistas.isError || asignadas.isError) ? <p role="alert">No se pudo cargar la configuración. <button className="underline" onClick={() => { void permisos.refetch(); void vistas.refetch(); void asignadas.refetch(); }}>Reintentar</button></p> : (!permisos.currentData || !vistas.currentData || !asignadas.currentData) ? <p>Cargando configuración…</p> : rol.activo && <>
 <Seleccion key={`p-${rol.id}-${JSON.stringify(rol.permisos)}`} title="Permisos" opciones={permisos.currentData} inicial={rol.permisos.map(p => p.id)} onSave={permisoIds => saveP({ gestionId, rolId: rol.id, permisoIds }).unwrap()}/>
 <Seleccion key={`v-${rol.id}-${JSON.stringify(asignadas.currentData.vistaIds)}`} title="Vistas" opciones={vistas.currentData} inicial={asignadas.currentData.vistaIds} onSave={vistaIds => saveV({ gestionId, rolId: rol.id, vistaIds }).unwrap()}/></>}
 </div>;
}
function Miembros({ gestionId, puedeRoles }: {
    gestionId: number;
    puedeRoles: boolean;
}) {
    const miembros = api.useAdminMiembrosQuery(gestionId);
    const roles = api.useAdminRolesGestionQuery(puedeRoles ? gestionId : skipToken);
    const [agregar, { isLoading: adding }] = api.useAdminAgregarMiembroMutation();
    const [desactivar] = api.useAdminDesactivarMiembroMutation();
    const [asignar] = api.useAdminRolesMiembroMutation();
    const [usuarioId, setUsuarioId] = useState('');
    const [filtroMiembros, setFiltroMiembros] = useState('');
    // Buscar al usuario por nombre, usuario o DNI (ya no por ID)
    const { data: usuarios = [], isLoading: cargandoUsuarios } = useGetUsuariosQuery({ activo: true });
    const opcionesUsuarios = usuarios.map((u) => ({
        value: String(u.id),
        label: `${u.nombres ?? ''} ${u.apellidoPaterno ?? ''} ${u.apellidoMaterno ?? ''}`.replace(/\s+/g, ' ').trim(),
        descripcion: [u.username ? `@${u.username}` : '', u.dni ? `DNI ${u.dni}` : ''].filter(Boolean).join(' · '),
    }));
    const normalizar = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    async function add() { const id = Number(usuarioId); if (!Number.isSafeInteger(id) || id <= 0) {
        toast.error('Elige un usuario.');
        return;
    } try {
        await agregar({ unidadGestionId: gestionId, usuarioId: id }).unwrap();
        setUsuarioId('');
        toast.success('Membresía activada');
    }
    catch (e) {
        toast.error(errorMensaje(e));
    } }
    return <div className="space-y-4"><div className="flex flex-wrap gap-2"><div className="w-full max-w-md"><SelectBuscable id="buscar-usuario" value={usuarioId} onChange={setUsuarioId} opciones={opcionesUsuarios} cargando={cargandoUsuarios} placeholder="Busca por nombre, usuario o DNI" placeholderBusqueda="Nombre, usuario o DNI…" buscadorDesde={0}/></div><Button disabled={adding} onClick={() => void add()}>Agregar / reactivar miembro</Button></div>
 <p className="text-sm text-muted-foreground">La cuenta debe existir. La membresía vincula al usuario con esta gestión.</p>
 {miembros.isError ? <button onClick={() => void miembros.refetch()}>Error al consultar miembros. Reintentar</button> : !miembros.currentData ? <p>Cargando miembros…</p> : <><Input aria-label="Filtrar miembros" className="max-w-md" placeholder="Filtrar miembros por nombre o usuario…" value={filtroMiembros} onChange={e => setFiltroMiembros(e.target.value)}/>{miembros.currentData.filter(m => !filtroMiembros.trim() || normalizar(`${m.usuario.nombres} ${m.usuario.apellidoPaterno} ${(m.usuario as { username?: string }).username ?? ''}`).includes(normalizar(filtroMiembros.trim()))).map(m => <div key={m.membresiaId} className="border rounded-xl p-4 space-y-3"><p className="font-semibold">{m.usuario.nombres} {m.usuario.apellidoPaterno} · ID {m.usuario.id} · {m.activo ? 'Miembro activo' : 'Inactivo'}</p><p className="text-sm">Roles: {m.roles.map(r => r.nombre).join(', ') || 'Sin roles'}</p>
 {m.activo && <Button variant="outline" onClick={async () => { if (!window.confirm('¿Desactivar la membresía de este usuario?'))
            return; try {
            await desactivar({ gestionId, usuarioId: m.usuario.id }).unwrap();
            toast.success('Membresía desactivada');
        }
        catch (e) {
            toast.error(errorMensaje(e));
        } }}>Desactivar membresía</Button>}
 {m.activo && roles.currentData && <Seleccion key={JSON.stringify(m.roles)} title="Roles del miembro" opciones={roles.currentData} inicial={m.roles.map(r => r.id)} onSave={rolIds => asignar({ gestionId, usuarioId: m.usuario.id, rolIds }).unwrap()}/>}
 </div>)}</>}{!puedeRoles && <p>Para seleccionar roles necesitas también acceso al catálogo de roles de esta gestión.</p>}
 </div>;
}
export function RolesVistaPage() {
    const { gestionId, tienePermiso } = usePermisosGestion();
    const puedeRoles = tienePermiso('gestion.roles.administrar');
    const puedeMiembros = tienePermiso('gestion.miembros.administrar');
    const roles = api.useAdminRolesGestionQuery(gestionId && puedeRoles ? gestionId : skipToken);
    const [crear, { isLoading }] = api.useAdminCrearRolMutation();
    const [tab, setTab] = useState('roles');
    const [selected, setSelected] = useState(0);
    const [codigo, setCodigo] = useState('');
    const [nombre, setNombre] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const rol = roles.currentData?.find(r => r.id === selected);
    return <GestionLayout title="Accesos por gestión"><PageHeader icon={<KeyRoundIcon />} title="Accesos por gestión" description="Roles, permisos, vistas y miembros de la gestión activa. Las vistas controlan el menú; los permisos autorizan las acciones." /><div className="flex gap-2">{puedeRoles && <Button variant={tab === 'roles' ? 'default' : 'outline'} onClick={() => setTab('roles')}>Roles y vistas</Button>}{puedeMiembros && <Button variant={tab === 'miembros' ? 'default' : 'outline'} onClick={() => setTab('miembros')}>Miembros</Button>}</div>
 {gestionId && (tab === 'miembros' || !puedeRoles) ? puedeMiembros && gestionId && <Miembros key={gestionId} gestionId={gestionId} puedeRoles={puedeRoles}/> : gestionId && puedeRoles && <>
 <form className="space-y-3 border rounded-xl p-4" onSubmit={async (e) => { e.preventDefault(); try {
            await crear({ gestionId, codigo: codigo.trim(), nombre: nombre.trim(), descripcion }).unwrap();
            setCodigo('');
            setNombre('');
            setDescripcion('');
            toast.success('Rol creado');
        }
        catch (err) {
            toast.error(errorMensaje(err));
        } }}><h2 className="font-semibold">Nuevo rol de esta gestión</h2><div className="grid md:grid-cols-3 gap-3"><Input required pattern="[A-Za-z][A-Za-z0-9_]*" maxLength={50} placeholder="Código: RESPONSABLE" value={codigo} onChange={e => setCodigo(e.target.value)}/><Input required maxLength={150} placeholder="Nombre" value={nombre} onChange={e => setNombre(e.target.value)}/><Input maxLength={2000} placeholder="Descripción" value={descripcion} onChange={e => setDescripcion(e.target.value)}/></div><Button disabled={isLoading || !nombre.trim()}>Crear rol</Button></form>
 {roles.isError ? <button onClick={() => void roles.refetch()}>No se pudieron consultar los roles. Reintentar</button> : <label className="block">Rol a configurar<SelectNativo className="block w-full rounded border bg-background p-2" value={selected} onChange={e => setSelected(Number(e.target.value))}><option value={0}>Selecciona un rol</option>{roles.currentData?.map(r => <option key={r.id} value={r.id}>{r.nombre} ({r.codigo}){!r.activo ? ' · Inactivo' : ''}</option>)}</SelectNativo></label>}
 {rol && <ConfigurarRol key={`${gestionId}-${rol.id}`} gestionId={gestionId} rol={rol}/>}</>}
 </GestionLayout>;
}
