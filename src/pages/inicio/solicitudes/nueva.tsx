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
import { Badge } from '@/components/ui/badge';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
  const [prioridad, setPrioridad] = useState<string>('MEDIA');
  const [asunto, setAsunto] = useState<string>('');
  const [descripcion, setDescripcion] = useState<string>('');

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
    const descVal = (formData.get('descripcion') as string)?.trim() || descripcion;

    if (!selectedUnidadId || !selectedAreaSolicitanteId || !selectedAreaDestinoId) {
      toast.error('Por favor selecciona la Unidad y el Área Destino.');
      return;
    }

    if (!asuntoVal || !descVal) {
      toast.error('El asunto y la descripción (motivo del apoyo) son obligatorios.');
      return;
    }

    const destinoValido = areasDestinoApoyo.some(
      (area) => String(area.id) === selectedAreaDestinoId,
    );

    if (!destinoValido) {
      toast.error('Selecciona el área de apoyo a la que va dirigida la solicitud.');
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
        asunto: asuntoVal,
        descripcion: descVal,
        prioridad,
      }).unwrap();

      toast.success(`Solicitud ${created.codigo} registrada.`);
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

            {/* 2. Área Destino (el procedimiento lo define el área al derivar) */}
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-brand-red" />
                  2. ¿A qué área va dirigida la solicitud?
                </CardTitle>
                <CardDescription className="text-xs">
                  Elige el área de apoyo. El área definirá qué procedimiento aplica cuando derive tu requerimiento.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <Field>
                  <FieldLabel htmlFor="areaDestinoId">Área destino *</FieldLabel>
                  <SelectBuscable
                    id="areaDestinoId"
                    value={selectedAreaDestinoId}
                    onChange={setSelectedAreaDestinoId}
                    opciones={areasDestinoApoyo.map((area) => ({ value: String(area.id), label: area.nombre, icono: <Building2 /> }))}
                    placeholder="Selecciona el área destino"
                    placeholderBusqueda="Buscar área…"
                  />
                </Field>
                {selectedAreaDestinoId && (
                  <div className="flex items-start gap-2.5 rounded-[10px] border border-border bg-brand-surface px-3.5 py-2.5 text-xs text-brand-slate">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
                    <span>
                      {selectedAreaDestinoNombre || 'El área destino'} revisará tu solicitud y elegirá el procedimiento que corresponda al derivarla.
                      Explica con claridad el motivo en la descripción.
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

                <Field>
                  <FieldLabel htmlFor="descripcion">Descripción y Sustento *</FieldLabel>
                  <Textarea
                    id="descripcion"
                    name="descripcion"
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    placeholder="Detalla los ítems requeridos, la justificación de la necesidad o la falla experimentada..."
                    rows={4}
                    required
                  />
                </Field>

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
