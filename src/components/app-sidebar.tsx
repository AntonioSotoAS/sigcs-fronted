import * as React from 'react';

import {
  NavMain,
  type NavGroup,
  type NavItem,
} from '@/components/nav-main';

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  useSidebar,
} from '@/components/ui/sidebar';

import { useLocation } from 'react-router-dom';
import { UnidadGestionSwitcher } from './unidad-gestion-switcher';
import { useAppSelector } from '@/store/hooks';
import { renderLucideIcon } from '@/lib/icon-helper';
import { esSuperadmin } from '@/modules/auth/utils/es-superadmin';
import { useAreaApoyo } from '@/modules/area/hooks/useAreaApoyo';
import { usePermisosGestion } from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import { ChartColumnIcon, StampIcon } from 'lucide-react';
import { useGetPermisoMisIndicadoresQuery } from '@/modules/formato/api/formatoApi';

import {
  useGetVistasNavegacionQuery,
} from '@/modules/acceso-gestion/api/accesoGestionApi';

function obtenerGestionId(): number | null {
  try {
    const raw = localStorage.getItem('active_unidad_gestion');

    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('id' in parsed)
    ) {
      return null;
    }

    const id = parsed.id;

    return typeof id === 'number' &&
      Number.isSafeInteger(id) &&
      id > 0
      ? id
      : null;
  } catch {
    return null;
  }
}

export function AppSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const { user, token } = useAppSelector(
    (state) => state.auth,
  );

  const location = useLocation();
  const { setOpenMobile } = useSidebar();

  // En móvil el menú se cierra al navegar
  React.useEffect(() => {
    setOpenMobile(false);
  }, [location.pathname, setOpenMobile]);

  const gestionId = obtenerGestionId();
  const isSuperAdmin = esSuperadmin(user);
  const { esApoyo } = useAreaApoyo();
  const { acceso } = usePermisosGestion();
  // «Visar indicadores»: superadmin y Coordinador del SGC
  const esCoordinadorSgc = isSuperAdmin || !!acceso?.roles.some((r) => r.codigo === 'COORDINADOR_SGC');
  // «Mis indicadores»: jefes de área y quienes suben indicadores
  const { data: permisoMios } = useGetPermisoMisIndicadoresQuery(gestionId ?? 0, { skip: !token || !gestionId || isSuperAdmin });
  const veMisIndicadores = isSuperAdmin || !!permisoMios?.puede;

  const omitirConsulta =
    !token || (gestionId === null && !isSuperAdmin);

  const {
    currentData: vistas,
    isFetching,
    isError,
    refetch,
  } = useGetVistasNavegacionQuery(gestionId, {
    skip: omitirConsulta,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });

  React.useEffect(() => {
    if (omitirConsulta) return;

    const actualizar = () => {
      void refetch();
    };

    window.addEventListener(
      'sigcs:permissions-updated',
      actualizar,
    );

    return () => {
      window.removeEventListener(
        'sigcs:permissions-updated',
        actualizar,
      );
    };
  }, [omitirConsulta, refetch]);

  const grupos = React.useMemo<NavGroup[]>(() => {
    const porSeccion = new Map<string, NavItem[]>();

    const ordenadas = [...(vistas ?? [])].sort(
      (a, b) =>
        a.seccion.localeCompare(b.seccion) ||
        a.orden - b.orden ||
        a.id - b.id,
    );

    // «Pendientes» y «Bandeja de área» se unieron a «Solicitudes»: se muestra una sola entrada.
    const URL_SOLICITUDES = '/inicio/solicitudes';
    const UNIDAS = ['/inicio/solicitudes/pendientes', '/inicio/solicitudes/bandeja-area'];
    // «Documentos» y «Tareas» por ahora solo los ve el superadmin.
    const SOLO_SUPERADMIN = ['/inicio/documentos', '/inicio/tareas'];
    // Pantallas retiradas del sistema (su vista puede seguir registrada en la BD)
    const RETIRADAS = ['/inicio/expedientes-sij'];
    const vistos = new Set<string>(['/inicio', '/inicio/organigrama', ...RETIRADAS, ...(isSuperAdmin ? [] : SOLO_SUPERADMIN)]);

    // «Inicio» (documentación de la Sala) lo tienen todos los perfiles, siempre primero.
    porSeccion.set('Principal', [{
      title: 'Inicio',
      url: '/inicio',
      icon: renderLucideIcon('LayoutDashboardIcon', 'h-4 w-4 shrink-0'),
    }, {
      title: 'Organigrama',
      url: '/inicio/organigrama',
      icon: renderLucideIcon('Network', 'h-4 w-4 shrink-0'),
    }, ...(veMisIndicadores ? [{
      title: 'Mis indicadores',
      url: '/inicio/mis-indicadores',
      icon: <ChartColumnIcon className="h-4 w-4 shrink-0" />,
    }] : []), ...(esCoordinadorSgc ? [{
      title: 'Visar indicadores',
      url: '/inicio/visar-indicadores',
      icon: <StampIcon className="h-4 w-4 shrink-0" />,
    }] : [])]);

    for (const vista of ordenadas) {
      const unida = UNIDAS.includes(vista.url);
      const url = unida ? URL_SOLICITUDES : vista.url;
      if (vistos.has(url)) continue;
      vistos.add(url);
      const seccion = vista.seccion || 'Principal';
      const items = porSeccion.get(seccion) ?? [];

      if (url === URL_SOLICITUDES) {
        // Todas las áreas: «Requerimientos» (lo que piden a otras áreas).
        // Las áreas de apoyo además: «Solicitudes» (lo que les llega).
        items.push({ title: 'Requerimientos', url: '/inicio/solicitudes/requerimientos', icon: renderLucideIcon('ClipboardList', 'h-4 w-4 shrink-0') });
        if (isSuperAdmin || esApoyo)
          items.push({ title: 'Solicitudes', url: '/inicio/solicitudes/recibidas', icon: renderLucideIcon('Inbox', 'h-4 w-4 shrink-0') });
      } else {
        items.push({
          title: vista.nombre,
          url,
          icon: renderLucideIcon(
            vista.icono,
            'h-4 w-4 shrink-0',
          ),
        });
        // «Opciones de servicio» va junto a «Servicios de apoyo» (misma configuración)
        if (url === '/inicio/configuracion/servicios') {
          items.push({ title: 'Opciones de servicio', url: '/inicio/configuracion/opciones-servicio', icon: renderLucideIcon('ListChecks', 'h-4 w-4 shrink-0') });
        }
      }

      porSeccion.set(seccion, items);
    }

    return [...porSeccion.entries()].map(
      ([seccion, items]) => ({
        label: seccion === 'Principal' ? undefined : seccion,
        items,
      }),
    );
  }, [vistas, isSuperAdmin, esApoyo, esCoordinadorSgc, veMisIndicadores]);

  const mensaje = 'px-5 py-3 text-sm text-white/60 group-data-[collapsible=icon]:hidden';

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="p-0">
        <UnidadGestionSwitcher />
      </SidebarHeader>

      <SidebarContent className="pt-1">
        {omitirConsulta ? (
          <p className={mensaje}>
            Selecciona una unidad de gestión para ver tus opciones.
          </p>
        ) : isFetching && !vistas ? (
          <p className={mensaje}>Cargando opciones…</p>
        ) : isError ? (
          <div className={`space-y-2 ${mensaje}`}>
            <p>No se pudieron cargar tus pantallas.</p>
            <button
              type="button"
              className="font-semibold text-brand-gold-soft underline underline-offset-2"
              onClick={() => void refetch()}
            >
              Reintentar
            </button>
          </div>
        ) : grupos.length === 0 ? (
          <p className={mensaje}>
            Aún no tienes pantallas asignadas. Pide acceso a tu administrador.
          </p>
        ) : (
          <NavMain groups={grupos} />
        )}
      </SidebarContent>
    </Sidebar>
  );
}
