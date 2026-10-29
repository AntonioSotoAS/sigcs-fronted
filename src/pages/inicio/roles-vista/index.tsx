import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { SidebarProvider, SidebarTrigger, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ShieldCheck,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  XCircle,
  Save,
  Layers,
  Lock,
} from 'lucide-react';
import { useGetRolesQuery } from '@/modules/rol/api/rolApi';
import {
  useGetVistasQuery,
  useGetRolVistasQuery,
  useAssignRolVistasMutation,
} from '@/modules/vista-modulo/api/vistaModuloApi';
import { renderLucideIcon } from '@/lib/icon-helper';
import toast from 'react-hot-toast';

export function RolesVistaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const { data: roles = [], isLoading: isLoadingRoles } = useGetRolesQuery();
  const { data: todasVistas = [], isLoading: isLoadingVistas } = useGetVistasQuery();

  const urlRolId = searchParams.get('rolId');
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);

  // Set default selected role
  useEffect(() => {
    if (roles.length > 0) {
      if (urlRolId) {
        const found = roles.find((r) => r.id === parseInt(urlRolId, 10));
        if (found) {
          setSelectedRoleId(found.id);
          return;
        }
      }
      if (!selectedRoleId) {
        // Prefer first non-superadmin or first role
        const firstNonSuper = roles.find((r) => r.nombre.toUpperCase() !== 'SUPERADMIN');
        setSelectedRoleId(firstNonSuper ? firstNonSuper.id : roles[0].id);
      }
    }
  }, [roles, urlRolId]);

  const selectedRole = useMemo(() => {
    return roles.find((r) => r.id === selectedRoleId) || null;
  }, [roles, selectedRoleId]);

  const isSuperAdmin = useMemo(() => {
    if (!selectedRole) return false;
    return (
      selectedRole.nombre.toUpperCase() === 'SUPERADMIN' ||
      selectedRole.nombre.toUpperCase() === 'SUPER ADMIN' ||
      selectedRole.id === 1
    );
  }, [selectedRole]);

  // Query assigned vistas for the selected role
  const {
    data: rolVistas = [],
    isLoading: isLoadingRolVistas,
    isFetching: isFetchingRolVistas,
  } = useGetRolVistasQuery(selectedRoleId || 0, {
    skip: !selectedRoleId,
  });

  const [assignRolVistas, { isLoading: isSaving }] = useAssignRolVistasMutation();

  // Selected vista IDs
  const [selectedVistaIds, setSelectedVistaIds] = useState<number[]>([]);

  // Synchronize selected vista IDs when rolVistas changes
  useEffect(() => {
    if (rolVistas) {
      setSelectedVistaIds(rolVistas.map((v) => v.id));
    }
  }, [rolVistas, selectedRoleId]);

  const handleRoleChange = (roleIdStr: string | null) => {
    if (!roleIdStr) return;
    const id = parseInt(roleIdStr, 10);
    setSelectedRoleId(id);
    setSearchParams({ rolId: String(id) });
  };

  const handleToggleVista = (vistaId: number) => {
    if (isSuperAdmin) return;
    setSelectedVistaIds((prev) =>
      prev.includes(vistaId) ? prev.filter((id) => id !== vistaId) : [...prev, vistaId]
    );
  };

  const handleSelectAll = () => {
    if (isSuperAdmin) return;
    const allActiveIds = todasVistas.filter((v) => v.activo).map((v) => v.id);
    setSelectedVistaIds(allActiveIds);
  };

  const handleClearAll = () => {
    if (isSuperAdmin) return;
    setSelectedVistaIds([]);
  };

  const handleToggleSection = (sectionName: string, select: boolean) => {
    if (isSuperAdmin) return;
    const sectionVistaIds = todasVistas
      .filter((v) => (v.seccion || 'Principal') === sectionName && v.activo)
      .map((v) => v.id);

    setSelectedVistaIds((prev) => {
      if (select) {
        return Array.from(new Set([...prev, ...sectionVistaIds]));
      } else {
        return prev.filter((id) => !sectionVistaIds.includes(id));
      }
    });
  };

  const handleSaveChanges = async () => {
    if (!selectedRoleId || isSuperAdmin) return;

    try {
      await assignRolVistas({
        rolId: selectedRoleId,
        data: { vistaIds: selectedVistaIds },
      }).unwrap();

      // Notificar al menú lateral para que recargue inmediatamente las vistas
      window.dispatchEvent(new CustomEvent('sigcs:permissions-updated'));

      toast.success(
        `Permisos actualizados para el rol ${selectedRole?.nombre || ''} exitosamente.`
      );
    } catch (error: any) {
      console.error('Error al guardar permisos:', error);
      toast.error(
        error?.data?.message || 'Hubo un error al actualizar los permisos del rol.'
      );
    }
  };

  // Group vistas by section
  const vistasBySection = useMemo(() => {
    const map: Record<string, typeof todasVistas> = {};
    for (const vista of todasVistas) {
      const sec = vista.seccion || 'Principal';
      if (!map[sec]) {
        map[sec] = [];
      }
      map[sec].push(vista);
    }
    // Sort items within each section by 'orden'
    Object.keys(map).forEach((sec) => {
      map[sec].sort((a, b) => (a.orden || 0) - (b.orden || 0));
    });
    return map;
  }, [todasVistas]);

  const activeVistasCount = todasVistas.filter((v) => v.activo).length;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 border-b px-4">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio/roles">Roles</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Roles - Vistas</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-4 pt-8 max-w-6xl w-full mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <ShieldCheck className="h-6 w-6 text-red-700" />
                Roles - Vista (Asignación de Permisos)
              </h2>
              <p className="text-sm text-muted-foreground">
                Controla qué vistas y enlaces del menú dinámico tiene habilitado cada rol.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => navigate('/inicio/vistas-modulo')}
                className="gap-2"
              >
                <Layers className="h-4 w-4" />
                Catálogo de Vistas
              </Button>
            </div>
          </div>

          {/* Role Selector Card */}
          <Card className="border-muted-foreground/20 shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle className="text-base font-semibold">
                    Seleccionar Rol a Configurar
                  </CardTitle>
                  <CardDescription>
                    Elige el rol para consultar y modificar sus accesos a las vistas.
                  </CardDescription>
                </div>
                <div className="w-full md:w-72">
                  {isLoadingRoles ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" /> Cargando roles...
                    </div>
                  ) : (
                    <Select
                      value={selectedRoleId ? String(selectedRoleId) : ''}
                      onValueChange={handleRoleChange}
                    >
                      <SelectTrigger className="w-full font-medium">
                        <SelectValue placeholder="Selecciona un rol..." />
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map((r) => (
                          <SelectItem key={r.id} value={String(r.id)}>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">{r.nombre}</span>
                              <span className="text-xs text-muted-foreground">
                                ({r.activo ? 'Activo' : 'Inactivo'})
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            </CardHeader>

            {selectedRole && (
              <CardContent className="pt-0">
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-md bg-muted/40 border border-muted-foreground/10">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-red-100 text-red-700 flex items-center justify-center font-bold">
                      {selectedRole.nombre.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground">
                          {selectedRole.nombre}
                        </span>
                        <Badge variant={selectedRole.activo ? 'default' : 'secondary'}>
                          {selectedRole.activo ? 'Rol Activo' : 'Inactivo'}
                        </Badge>
                        {isSuperAdmin && (
                          <Badge className="bg-amber-600 hover:bg-amber-700 text-white gap-1">
                            <Lock className="h-3 w-3" /> Acceso Total por Defecto
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {selectedRole.descripcion || 'Sin descripción'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">Permisos asignados</div>
                      <div className="text-base font-bold text-foreground">
                        {isSuperAdmin
                          ? `${activeVistasCount} de ${activeVistasCount} (100%)`
                          : `${selectedVistaIds.length} de ${activeVistasCount} vistas`}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            )}
          </Card>

          {/* SuperAdmin Notice Banner */}
          {isSuperAdmin ? (
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm">
                  Rol SUPERADMIN: Acceso Automático a Todas las Vistas
                </h4>
                <p className="text-sm text-amber-800/90 mt-1">
                  Por diseño del sistema, los usuarios con el rol <strong>SUPERADMIN</strong> tienen
                  habilitadas y visibles <strong>todas las vistas y módulos del sistema por defecto</strong>,
                  sin necesidad de marcarlas una por una. Abajo puedes ver el catálogo completo al que
                  tiene acceso.
                </p>
              </div>
            </div>
          ) : (
            /* Action bar for standard roles */
            <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-3 rounded-lg border shadow-sm">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSelectAll}
                  className="gap-1.5 text-xs font-medium"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Seleccionar Todas
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleClearAll}
                  className="gap-1.5 text-xs font-medium"
                >
                  <XCircle className="h-3.5 w-3.5 text-slate-500" />
                  Limpiar Selección
                </Button>
              </div>

              <Button
                onClick={handleSaveChanges}
                disabled={isSaving || isFetchingRolVistas}
                className="gap-2 bg-red-700 hover:bg-red-800 text-white font-medium"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Guardar Permisos del Rol
              </Button>
            </div>
          )}

          {/* Content: Sections and Views Grid */}
          {isLoadingVistas || isLoadingRolVistas || isFetchingRolVistas ? (
            <div className="flex flex-col justify-center items-center h-48 gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-red-700" />
              <p className="text-sm text-muted-foreground">Cargando vistas y permisos...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(vistasBySection).map(([sectionName, vistas]) => {
                const sectionActiveIds = vistas.filter((v) => v.activo).map((v) => v.id);
                const sectionSelectedCount = sectionActiveIds.filter((id) =>
                  isSuperAdmin ? true : selectedVistaIds.includes(id)
                ).length;
                const isSectionAllSelected =
                  sectionActiveIds.length > 0 &&
                  sectionSelectedCount === sectionActiveIds.length;

                return (
                  <Card key={sectionName} className="overflow-hidden border shadow-sm">
                    <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-base text-foreground">
                            Sección: {sectionName}
                          </span>
                          <Badge variant="outline" className="text-xs font-mono">
                            {sectionSelectedCount} / {sectionActiveIds.length} activas
                          </Badge>
                        </div>
                        {!isSuperAdmin && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              handleToggleSection(sectionName, !isSectionAllSelected)
                            }
                            className="text-xs h-7 text-muted-foreground hover:text-foreground"
                          >
                            {isSectionAllSelected
                              ? 'Desmarcar sección'
                              : 'Marcar toda la sección'}
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {vistas.map((vista) => {
                          const isChecked = isSuperAdmin
                            ? true
                            : selectedVistaIds.includes(vista.id);

                          return (
                            <div
                              key={vista.id}
                              onClick={() => handleToggleVista(vista.id)}
                              className={`flex items-start gap-3 p-3 rounded-lg border transition-all cursor-pointer ${isChecked
                                  ? 'bg-red-50/50 border-red-300 dark:bg-red-950/20'
                                  : 'bg-card border-border hover:border-muted-foreground/40'
                                } ${!vista.activo ? 'opacity-60 bg-muted/20' : ''}`}
                            >
                              <div className="pt-0.5" onClick={(e) => e.stopPropagation()}>
                                <Checkbox
                                  checked={isChecked}
                                  disabled={isSuperAdmin || !vista.activo}
                                  onCheckedChange={() => handleToggleVista(vista.id)}
                                  className="data-[state=checked]:bg-red-700 data-[state=checked]:border-red-700"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <div className="h-6 w-6 rounded bg-muted flex items-center justify-center shrink-0">
                                    {renderLucideIcon(vista.icono, 'h-3.5 w-3.5 text-foreground')}
                                  </div>
                                  <span className="font-semibold text-sm truncate">
                                    {vista.nombre}
                                  </span>
                                </div>
                                <code className="text-[11px] font-mono text-muted-foreground bg-muted/60 px-1 py-0.5 rounded truncate block">
                                  {vista.url}
                                </code>
                                {vista.descripcion && (
                                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                    {vista.descripcion}
                                  </p>
                                )}
                                {!vista.activo && (
                                  <Badge variant="secondary" className="mt-2 text-[10px] py-0 px-1.5">
                                    Vista Inactiva
                                  </Badge>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Bottom Save Bar for convenience */}
          {!isSuperAdmin && (
            <div className="flex justify-end pt-4 pb-8">
              <Button
                onClick={handleSaveChanges}
                disabled={isSaving || isFetchingRolVistas}
                size="lg"
                className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold px-8"
              >
                {isSaving ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Save className="h-5 w-5" />
                )}
                Guardar Permisos del Rol
              </Button>
            </div>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}