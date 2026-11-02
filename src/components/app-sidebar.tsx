import * as React from 'react';

import {
  NavMain,
  type NavGroup,
  type NavItem,
} from '@/components/nav-main';

import { NavUser } from '@/components/nav-user';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from '@/components/ui/sidebar';

import { UnidadGestionSwitcher } from './unidad-gestion-switcher';
import { NotificacionesPopover } from '@/components/notificaciones-popover';
import { useAppSelector } from '@/store/hooks';
import { renderLucideIcon } from '@/lib/icon-helper';
import { esSuperadmin } from '@/modules/auth/utils/es-superadmin';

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

  const gestionId = obtenerGestionId();
  const isSuperAdmin = esSuperadmin(user);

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

    for (const vista of ordenadas) {
      const seccion = vista.seccion || 'Principal';
      const items = porSeccion.get(seccion) ?? [];

      items.push({
        title: vista.nombre,
        url: vista.url,
        icon: renderLucideIcon(
          vista.icono,
          'h-4 w-4 shrink-0',
        ),
      });

      porSeccion.set(seccion, items);
    }

    return [...porSeccion.entries()].map(
      ([seccion, items]) => ({
        label: seccion === 'Principal' ? undefined : seccion,
        items,
      }),
    );
  }, [vistas]);

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <div className="flex items-center justify-between gap-1">
          <div className="min-w-0 flex-1">
            <UnidadGestionSwitcher />
          </div>

          <NotificacionesPopover />
        </div>
      </SidebarHeader>

      <SidebarContent>
        {omitirConsulta ? (
          <p className="p-4 text-sm text-muted-foreground">
            Selecciona una gestión para consultar sus opciones.
          </p>
        ) : isFetching ? (
          <p className="p-4 text-sm text-muted-foreground">
            Actualizando opciones…
          </p>
        ) : isError ? (
          <div className="space-y-2 p-4 text-sm">
            <p>No se pudieron consultar tus vistas.</p>

            <button
              type="button"
              className="underline"
              onClick={() => void refetch()}
            >
              Reintentar
            </button>
          </div>
        ) : grupos.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            No tienes vistas asignadas.
          </p>
        ) : (
          <NavMain groups={grupos} />
        )}
      </SidebarContent>

      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
