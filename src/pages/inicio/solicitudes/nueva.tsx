import { SelectBuscable } from '@/components/ui/select-buscable';
import { ClipboardPlusIcon } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"
import { AppTopbar } from "@/components/app-topbar"
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Loader2,
  Building2,
  GitBranch,
  Send,
  Layers,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { skipToken } from '@reduxjs/toolkit/query';

import {
  useGetAreasGestionQuery,
} from '@/modules/area/api/areaApi';
import {
  useGetProcedimientosQuery,
  type PaginatedProcedimientosResponse,
} from '@/modules/procedimiento/api/procedimientoApi';
import {
  useGetMisUnidadesGestionQuery,
} from '@/modules/unidad-gestion/api/unidadGestionApi';

import {
  usePermisosGestion,
} from '@/modules/acceso-gestion/hooks/use-permisos-gestion';

import {
  esSuperadmin,
} from '@/modules/auth/utils/es-superadmin';
import { useCreateSolicitudMutation } from '@/modules/solicitud/api/solicitudApi';
import { useGetServiciosApoyoQuery } from '@/modules/servicio-apoyo/servicioApoyoApi';
import { SelectorProcedimientoDerivacion } from '@/components/solicitudes/SelectorProcedimientoDerivacion';
import { cn } from '@/lib/utils';
import { useAppSelector } from '@/store/hooks';
import { FlujoIntegralBanner } from '@/components/flujo-integral-banner';
import toast from 'react-hot-toast';

export function SolicitudesNuevaPage() {
  const navigate = useNavigate();
  const currentUser = useAppSelector((state) => state.auth.user);

  const {
    gestionId,
    tienePermiso,
  } = usePermisosGestion();

  const puedeCrear = tienePermiso('solicitudes.crear');
  const isSuperAdmin = esSuperadmin(currentUser);

  const {
    currentData: unidades = [],
  } = useGetMisUnidadesGestionQuery();

  const activeUnidad = unidades.find(
    (unidad) => unidad.id === gestionId,
  );

  const {
    currentData: areas = [],
    isFetching: cargandoAreas,
    isError: errorAreas,
  } = useGetAreasGestionQuery(
    gestionId !== null && puedeCrear
      ? gestionId
      : skipToken,
  );

  const [createSolicitud, { isLoading: isSubmitting }] = useCreateSolicitudMutation();

  const selectedUnidadId =
    gestionId === null ? '' : String(gestionId);
  const [selectedProcesoOrigenId, setSelectedProcesoOrigenId] = useState<string>('');
  const [selectedAreaSolicitanteId, setSelectedAreaSolicitanteId] = useState<string>(
    currentUser?.area?.id ? String(currentUser.area.id) : ''
  );
  const areasSolicitantesDisponibles = isSuperAdmin
    ? areas
    : areas.filter(
      (area) => area.id === currentUser?.area?.id,
    );
  const [selectedAreaDestinoId, setSelectedAreaDestinoId] = useState<string>('');
  const [servicioId, setServicioId] = useState<string>('');
  const [procedimientoId, setProcedimientoId] = useState<string>('');

  // Jefe de área: elige el procedimiento y llena sus formatos.
  // Trabajador: formulario estándar con un servicio; pasa primero por su jefe.
  const areaSolicitanteSel = areas.find((a) => String(a.id) === selectedAreaSolicitanteId);
  const jefeArea = areaSolicitanteSel?.responsable ?? null;
  const esJefe = isSuperAdmin || (!!currentUser?.id && jefeArea?.id === currentUser.id);
  const nombreJefe = jefeArea ? `${jefeArea.nombres ?? ''} ${jefeArea.apellidoPaterno ?? ''}`.trim() : '';
  const [prioridad, setPrioridad] = useState<string>('MEDIA');
  const [asunto, setAsunto] = useState<string>('');

    const [paginaOrigen, setPaginaOrigen] = useState(1);

    const puedeLeerProcedimientos =
      tienePermiso('procedimientos.leer');

    const {
      currentData: respuestaOrigen,
      isFetching: cargandoOrigen,
      isError: errorOrigen,
    } = useGetProcedimientosQuery(
      gestionId !== null &&
        selectedAreaSolicitanteId !== '' &&
        puedeLeerProcedimientos
        ? {
          unidadGestionId: gestionId,
          soloPrincipales: true,
          areaId: Number(selectedAreaSolicitanteId),
          page: paginaOrigen,
          limit: 20,
        }
        : skipToken,
    );

    const datosOrigen:
      PaginatedProcedimientosResponse | undefined =
      respuestaOrigen;

  const procesosOrigenDisponibles =
    (datosOrigen?.items ?? []).filter(
      (procedimiento) =>
        procedimiento.activo &&
        String(procedimiento.area?.id) === selectedAreaSolicitanteId,
    );

  const areasDestinoApoyo = areas.filter(
    (area) => area.tipoGestion === 'APOYO',
  );

  const { currentData: servicios = [], isFetching: cargandoServicios } = useGetServiciosApoyoQuery(
    gestionId !== null && selectedAreaDestinoId
      ? { unidadGestionId: gestionId, areaId: Number(selectedAreaDestinoId) }
      : skipToken,
  );
  const servicioSel = servicios.find((x) => String(x.id) === servicioId);

  // Nombres descriptivos para renderizar en los SelectValue
  const selectedUnidadNombre = useMemo(() => {
    return (
      unidades.find((u) => String(u.id) === selectedUnidadId)?.nombre ||
      (activeUnidad && String(activeUnidad.id) === selectedUnidadId ? activeUnidad.nombre : undefined)
    );
  }, [unidades, selectedUnidadId, activeUnidad]);



  const selectedAreaDestinoNombre = useMemo(() => {
    const a = areas.find((item) => String(item.id) === selectedAreaDestinoId);
    return a ? a.nombre : undefined;
  }, [areas, selectedAreaDestinoId]);




  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (
      !puedeCrear ||
      gestionId === null ||
      !activeUnidad ||
      cargandoAreas ||
      errorAreas
    ) {
      toast.error(
        'No se pudo validar la gestión y sus áreas.',
      );
      return;
    }

    const areaOrigenValida =
      areasSolicitantesDisponibles.some(
        (area) =>
          String(area.id) === selectedAreaSolicitanteId,
      );

    if (!areaOrigenValida) {
      toast.error(
        'Selecciona un área solicitante válida para esta gestión.',
      );
      return;
    }

    const formData = new FormData(e.currentTarget);
    const asuntoVal = (formData.get('asunto') as string)?.trim() || asunto;

    if (!selectedUnidadId || !selectedAreaSolicitanteId || !selectedAreaDestinoId) {
      toast.error('Por favor selecciona la Unidad y el Área Destino.');
      return;
    }

    if (!asuntoVal) {
      toast.error('El asunto es obligatorio.');
      return;
    }

    const destinoValido = areasDestinoApoyo.some(
      (area) => String(area.id) === selectedAreaDestinoId,
    );

    if (!destinoValido) {
      toast.error('Selecciona el área de apoyo a la que va dirigida la solicitud.');
      return;
    }

    if (esJefe && !procedimientoId) {
      toast.error('Elige el procedimiento que se aplicará.');
      return;
    }
    if (!esJefe && !servicioSel) {
      toast.error('Elige el servicio que necesitas.');
      return;
    }
    if (!esJefe && !jefeArea) {
      toast.error('Tu área no tiene jefe configurado. Pide al administrador que lo asigne.');
      return;
    }

    if (
      selectedProcesoOrigenId &&
      (
        cargandoOrigen ||
        errorOrigen ||
        !procesosOrigenDisponibles.some(
          (procedimiento) =>
            String(procedimiento.id) === selectedProcesoOrigenId,
        )
      )
    ) {
      toast.error('El procedimiento de origen no es válido.');
      return;
    }

    try {
      const created = await createSolicitud({
        unidadGestionId: gestionId,
        procesoOrigenId: selectedProcesoOrigenId ? parseInt(selectedProcesoOrigenId, 10) : undefined,
        areaSolicitanteId: parseInt(selectedAreaSolicitanteId, 10),
        areaDestinoId: parseInt(selectedAreaDestinoId, 10),
        procedimientoDestinoId: esJefe ? Number(procedimientoId) : undefined,
        servicioId: servicioSel ? servicioSel.id : undefined,
        asunto: asuntoVal,
        prioridad,
      }).unwrap();

      if (created.estado === 'PENDIENTE_APROBACION' && esJefe) {
        toast.success(`Solicitud ${created.codigo} registrada. Completa los formatos y envíala.`, { duration: 6000 });
      } else if (created.estado === 'PENDIENTE_APROBACION') {
        toast.success(`Solicitud ${created.codigo} enviada a tu jefe de área para su aprobación.`, { duration: 6000 });
      } else {
        toast.success(`Solicitud ${created.codigo} enviada a ${selectedAreaDestinoNombre ?? 'el área destino'}.`);
      }
      navigate(`/inicio/solicitudes/${created.id}`);
    } catch (error: any) {
      console.error('Error al registrar solicitud:', error);
      toast.error(error?.data?.message || 'Hubo un error al registrar la solicitud.');
    }
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppTopbar>
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio/solicitudes">Solicitudes</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Nueva Solicitud</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </AppTopbar>

        <div className="flex flex-1 flex-col gap-6 p-4 md:p-8 max-w-5xl w-full mx-auto">
          <PageHeader
            icon={<ClipboardPlusIcon />}
            title="Nueva solicitud"
            description="Elige el área de apoyo y el procedimiento para registrar tu requerimiento."
          />

          {/* Mapa Visual del Flujo Integral */}
          <FlujoIntegralBanner defaultExpanded={true} />

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 1. Contexto de Origen */}
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-brand-red" />
                      1. Contexto de Origen (Dónde surge la necesidad)
                    </CardTitle>
                    <CardDescription className="text-xs mt-0.5">
                      La Unidad de Gestión y el proceso judicial de referencia sirven como antecedente institucional.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <Field>
                  <FieldLabel htmlFor="unidadGestionId">Unidad de Gestión *</FieldLabel>
                  <Input
                    id="unidadGestionId"
                    value={selectedUnidadNombre ?? ''}
                    placeholder="Selecciona una gestión antes de continuar"
                    readOnly
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="areaSolicitanteId">Área Solicitante *</FieldLabel>
                  <SelectBuscable
                    id="areaSolicitanteId"
                    value={selectedAreaSolicitanteId}
                    onChange={(value) => {
                      setSelectedAreaSolicitanteId(value);
                      setSelectedProcesoOrigenId('');
                      setPaginaOrigen(1);
                    }}
                    opciones={areasSolicitantesDisponibles.map((a) => ({ value: String(a.id), label: a.nombre, icono: <Building2 /> }))}
                    placeholder="Selecciona el área"
                    placeholderBusqueda="Buscar área…"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="procesoOrigenId">Proceso Origen (Referencia)</FieldLabel>
                  <SelectBuscable
                    id="procesoOrigenId"
                    value={selectedProcesoOrigenId}
                    onChange={setSelectedProcesoOrigenId}
                    limpiable
                    disabled={!selectedAreaSolicitanteId || !puedeLeerProcedimientos || errorOrigen}
                    cargando={cargandoOrigen}
                    opciones={procesosOrigenDisponibles.map((p: any) => ({ value: String(p.id), label: p.nombre, etiqueta: p.codigo, descripcion: p.version ? `Versión ${p.version}` : undefined }))}
                    placeholder={selectedAreaSolicitanteId ? 'Opcional: procedimiento de origen' : 'Primero elige el área solicitante'}
                    placeholderBusqueda="Buscar por código o nombre…"
                  />

                  {errorOrigen && (
                    <p className="text-sm text-red-600">
                      No se pudieron cargar los procedimientos de origen.
                    </p>
                  )}

                  {selectedAreaSolicitanteId && puedeLeerProcedimientos && (
                    <div className="mt-2 flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={paginaOrigen <= 1 || cargandoOrigen}
                        onClick={() => {
                          setSelectedProcesoOrigenId('');
                          setPaginaOrigen((pagina) => pagina - 1);
                        }}
                      >
                        Anterior
                      </Button>

                      <span className="text-xs">
                        Página {paginaOrigen}
                      </span>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={
                          cargandoOrigen ||
                          errorOrigen ||
                          !datosOrigen ||
                          paginaOrigen >= datosOrigen.totalPages
                        }
                        onClick={() => {
                          setSelectedProcesoOrigenId('');
                          setPaginaOrigen((pagina) => pagina + 1);
                        }}
                      >
                        Siguiente
                      </Button>
                    </div>
                  )}
                </Field>
              </CardContent>
            </Card>

            {/* 2. Área destino y servicio (trabajador) o procedimiento (jefe) */}
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-brand-red" />
                  {esJefe ? '2. ¿A qué área y procedimiento va dirigida?' : '2. ¿Qué necesitas y de qué área?'}
                </CardTitle>
                <CardDescription className="text-xs">
                  {esJefe
                    ? 'Como jefe de área, eliges directamente el procedimiento del área de apoyo y llenas sus formatos.'
                    : 'Elige el área de apoyo y el servicio. Tu solicitud irá primero a tu jefe de área para su aprobación.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <Field>
                  <FieldLabel htmlFor="areaDestinoId">Área destino *</FieldLabel>
                  <SelectBuscable
                    id="areaDestinoId"
                    value={selectedAreaDestinoId}
                    onChange={(v) => { setSelectedAreaDestinoId(v); setServicioId(''); setProcedimientoId(''); }}
                    opciones={areasDestinoApoyo.map((area) => ({ value: String(area.id), label: area.nombre, icono: <Building2 /> }))}
                    placeholder="Selecciona el área destino"
                    placeholderBusqueda="Buscar área…"
                  />
                </Field>

                {selectedAreaDestinoId && esJefe && (
                  <Field>
                    <FieldLabel htmlFor="procedimientoJefe">Procedimiento *</FieldLabel>
                    <SelectorProcedimientoDerivacion
                      id="procedimientoJefe"
                      gestionId={gestionId}
                      areaId={Number(selectedAreaDestinoId)}
                      value={procedimientoId}
                      onChange={setProcedimientoId}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Si el procedimiento tiene formatos de registro, al guardar irás a la solicitud para llenarlos y enviarla.
                    </p>
                  </Field>
                )}

                {selectedAreaDestinoId && !esJefe && (
                  <Field>
                    <FieldLabel>Servicio *</FieldLabel>
                    {cargandoServicios ? (
                      <p className="text-xs text-muted-foreground">Cargando servicios…</p>
                    ) : servicios.length === 0 ? (
                      <p className="rounded-[10px] border border-dashed border-border px-3 py-2.5 text-xs text-muted-foreground">
                        {selectedAreaDestinoNombre} aún no tiene servicios configurados.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label="Servicio">
                        {servicios.map((sv) => {
                          const activo = String(sv.id) === servicioId;
                          return (
                            <button
                              key={sv.id}
                              type="button"
                              role="radio"
                              aria-checked={activo}
                              onClick={() => {
                                setServicioId(String(sv.id));
                                if (!asunto.trim() || servicios.some((x) => asunto === `${x.nombre} - ${selectedAreaDestinoNombre}`)) {
                                  setAsunto(`${sv.nombre} - ${selectedAreaDestinoNombre}`);
                                }
                              }}
                              className={cn(
                                'flex flex-col gap-1 rounded-[12px] border-2 p-3.5 text-left transition-all',
                                activo ? 'border-brand-red bg-red-50/70 ring-2 ring-red-500/15' : 'border-border bg-white hover:border-[#C9CDD8]',
                              )}
                            >
                              <span className="flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-brand-ink">{sv.nombre}</span>
                                {activo && <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-red" />}
                              </span>
                              {sv.descripcion && <span className="text-xs leading-snug text-brand-slate">{sv.descripcion}</span>}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </Field>
                )}

                {selectedAreaDestinoId && !esJefe && (
                  <div className="flex items-start gap-2.5 rounded-[10px] border border-border bg-brand-surface px-3.5 py-2.5 text-xs text-brand-slate">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
                    <span>
                      {jefeArea
                        ? <>Tu solicitud irá a <strong className="text-brand-ink">{nombreJefe}</strong> (jefe de tu área), que elegirá el procedimiento y la enviará a {selectedAreaDestinoNombre}.</>
                        : <>Tu área aún no tiene jefe configurado; pide al administrador que lo asigne para poder enviar solicitudes.</>}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Detalle y sustento del requerimiento */}
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Layers className="h-4 w-4 text-brand-red" />
                  3. Detalle y motivo del requerimiento
                </CardTitle>
                <CardDescription className="text-xs">
                  Describe puntualmente lo que requieres para que el área resuelva y cierre tu atención con total precisión.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Field className="md:col-span-3">
                    <FieldLabel htmlFor="asunto">Asunto del Requerimiento *</FieldLabel>
                    <Input
                      id="asunto"
                      name="asunto"
                      value={asunto}
                      onChange={(e) => setAsunto(e.target.value)}
                      placeholder="ej. Requerimiento de 2 tóners negros para impresora de secretaría"
                      maxLength={255}
                      required
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="prioridad">Prioridad</FieldLabel>
                    <SelectBuscable
                      id="prioridad"
                      value={prioridad}
                      onChange={(v) => setPrioridad(v || 'MEDIA')}
                      opciones={[
                        { value: 'BAJA', label: 'Baja', icono: <span className="block size-2.5 rounded-full bg-[#9CA3AF]" /> },
                        { value: 'MEDIA', label: 'Media', icono: <span className="block size-2.5 rounded-full bg-[#2563EB]" /> },
                        { value: 'ALTA', label: 'Alta', icono: <span className="block size-2.5 rounded-full bg-[#D97706]" /> },
                        { value: 'URGENTE', label: 'Urgente', icono: <span className="block size-2.5 rounded-full bg-[#DC2626]" /> },
                      ]}
                    />
                  </Field>
                </div>

                {/* Banner de confirmación de flujo institucional */}
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <p className="text-xs text-muted-foreground">
                    La solicitud seguirá el procedimiento seleccionado y conservará su historial de atención, evidencias y conformidad. Firma PJ todavía está pendiente de integración.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex justify-end gap-3 pb-8">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/inicio/solicitudes')}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="gap-2 font-semibold px-6 shadow-sm"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Enviar solicitud
              </Button>
            </div>
          </form>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
