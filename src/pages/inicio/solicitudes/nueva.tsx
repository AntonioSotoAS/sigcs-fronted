import { FormatosEnFormulario } from '@/components/solicitudes/FormatosEnFormulario';
import { useContextoFormato } from '@/formatos/contexto';
import { cargarFormato, validarFormato } from '@/formatos/registro';
import type { ErroresFormato } from '@/formatos/tipos';
import { useCrearRegistroMutation, useGetFormatosProcedimientoQuery } from '@/modules/formato/api/formatoApi';
import { ClipboardPlusIcon } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"
import { AppTopbar } from "@/components/app-topbar"
import { useState, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Loader2,
  Building2,
  GitBranch,
  Send,
  Layers,
  CheckCircle2,
  Check,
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
  const [crearRegistroFormato] = useCrearRegistroMutation();
  const [valoresFormatos, setValoresFormatos] = useState<Record<number, unknown>>({});
  const [erroresFormatos, setErroresFormatos] = useState<Record<number, ErroresFormato | undefined>>({});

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
  const [selectedProcedimientoDestinoId, setSelectedProcedimientoDestinoId] = useState<string>('');
  const [prioridad, setPrioridad] = useState<string>('MEDIA');
  const [asunto, setAsunto] = useState<string>('');
  const [descripcion, setDescripcion] = useState<string>('');

  const [paginaDestino, setPaginaDestino] = useState(1);
    const [paginaOrigen, setPaginaOrigen] = useState(1);

    const puedeLeerProcedimientos =
      tienePermiso('procedimientos.leer');

    const {
      currentData: respuestaDestino,
      isFetching: cargandoDestino,
      isError: errorDestino,
    } = useGetProcedimientosQuery(
      gestionId !== null &&
        selectedAreaDestinoId !== '' &&
        puedeLeerProcedimientos
        ? {
          unidadGestionId: gestionId,
          soloPrincipales: true,
          areaId: Number(selectedAreaDestinoId),
          page: paginaDestino,
          limit: 20,
        }
        : skipToken,
    );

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

    const datosDestino:
      PaginatedProcedimientosResponse | undefined =
      respuestaDestino;

    const datosOrigen:
      PaginatedProcedimientosResponse | undefined =
      respuestaOrigen;

    const procedimientosDestinoDisponibles =
      (datosDestino?.items ?? []).filter(
        (procedimiento) =>
          procedimiento.activo &&
          procedimiento.esPrincipal === true &&
          String(procedimiento.area?.id) === selectedAreaDestinoId,
      );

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

  const selectedAreaSolicitanteNombre = useMemo(() => {
    return (
      areas.find((a) => String(a.id) === selectedAreaSolicitanteId)?.nombre ||
      (currentUser?.area && String(currentUser.area.id) === selectedAreaSolicitanteId
        ? currentUser.area.nombre
        : undefined)
    );
  }, [areas, selectedAreaSolicitanteId, currentUser?.area]);

  const selectedProcesoOrigenNombre = useMemo(() => {
    const p = procesosOrigenDisponibles.find((item: any) => String(item.id) === selectedProcesoOrigenId);
    return p ? `${p.nombre} (${p.codigo})` : undefined;
  }, [procesosOrigenDisponibles, selectedProcesoOrigenId]);

  const selectedAreaDestinoNombre = useMemo(() => {
    const a = areas.find((item) => String(item.id) === selectedAreaDestinoId);
    return a ? a.nombre : undefined;
  }, [areas, selectedAreaDestinoId]);

  const selectedProcedimientoDestino = useMemo(() => {
    return procedimientosDestinoDisponibles.find(
      (item: any) => String(item.id) === selectedProcedimientoDestinoId
    );
  }, [procedimientosDestinoDisponibles, selectedProcedimientoDestinoId]);

  const selectedProcedimientoDestinoNombre = useMemo(() => {
    return selectedProcedimientoDestino
      ? `${selectedProcedimientoDestino.nombre} (${selectedProcedimientoDestino.codigo})`
      : undefined;
  }, [selectedProcedimientoDestino]);


  // Formatos digitales que el solicitante llena al registrar (momento REGISTRO)
  const procedimientoDestinoSel = procedimientosDestinoDisponibles.find(
    (p) => String(p.id) === selectedProcedimientoDestinoId,
  );
  const { currentData: formatosRegistro = [], isSuccess: formatosCargados } = useGetFormatosProcedimientoQuery(
    procedimientoDestinoSel
      ? { procedimientoId: procedimientoDestinoSel.id, momento: 'REGISTRO' }
      : skipToken,
  );
  const contextoFormato = useContextoFormato(
    null,
    procedimientoDestinoSel
      ? { id: procedimientoDestinoSel.id, codigo: procedimientoDestinoSel.codigo, version: procedimientoDestinoSel.version, nombre: procedimientoDestinoSel.nombre }
      : null,
  );

  // Asunto y descripción se completan con el formato mientras el usuario no los edite a mano.
  const asuntoAuto = useRef<string | null>(null);
  const descripcionAuto = useRef<string | null>(null);
  const autocompletarDesdeFormato = async (asociacionId: number, valor: unknown) => {
    const f = formatosRegistro.find((x) => x.id === asociacionId);
    const def = f ? await cargarFormato(f.codigo, f.revision) : null;
    const r = def?.resumen?.(valor);
    if (!r) return;
    if (r.asunto) {
      setAsunto((actual) => {
        const libre = !actual.trim() || actual === asuntoAuto.current || actual.startsWith('Requerimiento: ');
        if (!libre) return actual;
        asuntoAuto.current = r.asunto!;
        return r.asunto!;
      });
    }
    if (r.descripcion) {
      setDescripcion((actual) => {
        const libre = !actual.trim() || actual === descripcionAuto.current;
        if (!libre) return actual;
        descripcionAuto.current = r.descripcion!;
        return r.descripcion!;
      });
    }
  };

  /** Valida los formatos y devuelve sus datos listos para guardar, o null si hay errores. */
  const prepararFormatos = async () => {
    const listos: { asociacionId: number; datos: unknown }[] = [];
    const errores: Record<number, ErroresFormato | undefined> = {};
    for (const f of formatosRegistro) {
      const def = await cargarFormato(f.codigo, f.revision);
      if (!def) {
        if (f.obligatorio) errores[f.id] = { _: 'Este formato aún no está digitalizado.' };
        continue;
      }
      // Un formato opcional que nadie tocó no se guarda
      if (!f.obligatorio && valoresFormatos[f.id] === undefined) continue;
      const datos = valoresFormatos[f.id] ?? def.valoresIniciales(contextoFormato);
      const e = validarFormato(def, datos);
      if (e) errores[f.id] = e;
      else listos.push({ asociacionId: f.id, datos });
    }
    setErroresFormatos(errores);
    return Object.keys(errores).length ? null : listos;
  };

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
      toast.error('El asunto y la descripción son obligatorios.');
      return;
    }

    const destinoValido = areasDestinoApoyo.some(
      (area) => String(area.id) === selectedAreaDestinoId,
    );

    const procedimientoValido =
      procedimientosDestinoDisponibles.some(
        (procedimiento) =>
          String(procedimiento.id) === selectedProcedimientoDestinoId,
      );

    if (
      !puedeLeerProcedimientos ||
      !destinoValido ||
      !procedimientoValido ||
      cargandoDestino ||
      errorDestino
    ) {
      toast.error(
        'Selecciona un área de apoyo y un procedimiento destino válido.',
      );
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

    const formatosListos = await prepararFormatos();
    if (!formatosListos) {
      toast.error('Revisa los formatos: hay campos por completar.');
      return;
    }

    try {
      const created = await createSolicitud({
        unidadGestionId: gestionId,
        procesoOrigenId: selectedProcesoOrigenId ? parseInt(selectedProcesoOrigenId, 10) : undefined,
        areaSolicitanteId: parseInt(selectedAreaSolicitanteId, 10),
        areaDestinoId: parseInt(selectedAreaDestinoId, 10),
        procedimientoDestinoId:
          Number(selectedProcedimientoDestinoId),
        asunto: asuntoVal,
        descripcion: descVal,
        prioridad,
      }).unwrap();

      // Guarda los formatos llenados junto con la solicitud
      const fallidos: string[] = [];
      for (const f of formatosListos) {
        try {
          await crearRegistroFormato({ procedimientoFormatoId: f.asociacionId, solicitudId: created.id, datos: f.datos, enviar: true }).unwrap();
        } catch {
          fallidos.push(formatosRegistro.find((x) => x.id === f.asociacionId)?.anexo ?? 'un formato');
        }
      }
      if (fallidos.length) {
        toast.error(`La solicitud se registró, pero no se guardó: ${fallidos.join(', ')}. Puedes llenarlo desde el detalle.`, { duration: 7000 });
      }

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
                  <Select
                    value={selectedAreaSolicitanteId}
                    onValueChange={(value) => {
                      setSelectedAreaSolicitanteId(value || '');
                      setSelectedProcesoOrigenId('');
                      setPaginaOrigen(1);
                    }}
                  >
                    <SelectTrigger id="areaSolicitanteId" className="w-full">
                      <SelectValue placeholder="Selecciona Área...">
                        {selectedAreaSolicitanteNombre || 'Selecciona Área...'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {areasSolicitantesDisponibles.map((a) => (
                        <SelectItem key={a.id} value={String(a.id)}>
                          {a.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="procesoOrigenId">Proceso Origen (Referencia)</FieldLabel>
                  <Select
                    value={selectedProcesoOrigenId}
                    onValueChange={(v) => setSelectedProcesoOrigenId(v || '')}
                    disabled={
                      !selectedAreaSolicitanteId ||
                      !puedeLeerProcedimientos ||
                      cargandoOrigen ||
                      errorOrigen
                    }
                  >
                    <SelectTrigger id="procesoOrigenId" className="w-full">
                      <SelectValue placeholder="ej. Vista de la Causa">
                        {selectedProcesoOrigenNombre || 'ej. Vista de la Causa'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {procesosOrigenDisponibles.map((p: any) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          {p.nombre} ({p.codigo})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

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

            {/* 2. Área Destino y Procedimiento Normado */}
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-brand-red" />
                  2. ¿Hacia qué Área y Procedimiento va dirigida la solicitud?
                </CardTitle>
                <CardDescription className="text-xs">
                  Selecciona uno de los 3 pilares y elige el procedimiento específico normado para tu necesidad.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <Field>
                    <FieldLabel htmlFor="areaDestinoId">Área Destino Seleccionada *</FieldLabel>
                    <Select
                      value={selectedAreaDestinoId}
                        onValueChange = {(value) => {
                      setSelectedAreaDestinoId(value || '');
                    setSelectedProcedimientoDestinoId('');
                    setPaginaDestino(1);
                      }}
                    >
                    <SelectTrigger id="areaDestinoId" className="w-full font-medium">
                      <SelectValue placeholder="Selecciona Área Destino...">
                        {selectedAreaDestinoNombre || 'Selecciona Área Destino...'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                          {areasDestinoApoyo.map((area) => (
                            <SelectItem key={area.id} value={String(area.id)}>
                              {area.nombre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="procedimientoDestinoId">
                      Procedimiento destino *
                    </FieldLabel>
                    <Select
                      value={selectedProcedimientoDestinoId}
                      onValueChange={(v) => {
                        setSelectedProcedimientoDestinoId(v || '');
                        const found = procedimientosDestinoDisponibles.find((p: any) => String(p.id) === v);
                        if (found && !asunto) {
                          setAsunto(`Requerimiento: ${found.nombre}`);
                        }
                      }}
                      disabled={
                        !selectedAreaDestinoId ||
                        !puedeLeerProcedimientos ||
                        cargandoDestino ||
                        errorDestino
                      }
                    >
                      <SelectTrigger id="procedimientoDestinoId" className="w-full font-medium">
                        <SelectValue
                          placeholder={
                            selectedAreaDestinoId
                              ? 'Selecciona un procedimiento...'
                              : 'Primero selecciona el área destino'
                          }
                        >
                          {selectedProcedimientoDestinoNombre ||
                            (selectedAreaDestinoId
                              ? 'Selecciona un procedimiento...'
                              : 'Primero selecciona el área destino')}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {procedimientosDestinoDisponibles.map((p: any) => (
                          <SelectItem key={p.id} value={String(p.id)}>
                            {p.codigo} — {p.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {errorDestino && (
                      <p className="text-sm text-red-600">
                        No se pudieron cargar los procedimientos destino.
                      </p>
                    )}

                    {selectedAreaDestinoId && puedeLeerProcedimientos && (
                      <div className="mt-2 flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={paginaDestino <= 1 || cargandoDestino}
                          onClick={() => {
                            setSelectedProcedimientoDestinoId('');
                            setPaginaDestino((pagina) => pagina - 1);
                          }}
                        >
                          Anterior
                        </Button>

                        <span className="text-xs">
                          Página {paginaDestino}
                        </span>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={
                            cargandoDestino ||
                            errorDestino ||
                            !datosDestino ||
                            paginaDestino >= datosDestino.totalPages
                          }
                          onClick={() => {
                            setSelectedProcedimientoDestinoId('');
                            setPaginaDestino((pagina) => pagina + 1);
                          }}
                        >
                          Siguiente
                        </Button>
                      </div>
                    )}
                  </Field>
                </div>

                {/* Selección Directa e Intuitiva de Procedimientos en Tarjetas */}
                {selectedAreaDestinoId && (
                  <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-red-100 text-brand-red dark:bg-red-900/50 dark:text-red-300">
                          <GitBranch className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            Procedimientos Normados de {selectedAreaDestinoNombre || 'esta Área'}
                          </h4>
                          <p className="text-[11px] text-muted-foreground">
                            Haz clic en el procedimiento que necesitas para vincularlo a tu requerimiento.
                          </p>
                        </div>
                      </div>
                      {procedimientosDestinoDisponibles.length > 0 && (
                        <Badge variant="outline" className="text-xs bg-slate-50 text-slate-700 border-slate-200 font-medium">
                          {procedimientosDestinoDisponibles.length} disponible{procedimientosDestinoDisponibles.length > 1 ? 's' : ''}
                        </Badge>
                      )}
                    </div>

                    {procedimientosDestinoDisponibles.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {procedimientosDestinoDisponibles.map((proc: any) => {
                          const isSelected = selectedProcedimientoDestinoId === String(proc.id);
                          return (
                            <div
                              key={proc.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => {
                                setSelectedProcedimientoDestinoId(String(proc.id));
                                if (!asunto) {
                                  setAsunto(`Requerimiento: ${proc.nombre}`);
                                }
                              }}
                              className={`p-3.5 rounded-xl border-2 text-left transition-all flex flex-col justify-between gap-2.5 cursor-pointer select-none ${isSelected
                                ? 'bg-red-50/90 border-red-600 ring-2 ring-red-500/20 shadow-[0_1px_2px_rgba(16,24,40,.04)] dark:bg-red-950/40 dark:border-red-500'
                                : 'bg-white hover:bg-slate-50/80 border-slate-200 hover:border-slate-300 dark:bg-slate-900 dark:border-slate-800'
                                }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${isSelected
                                    ? 'bg-brand-red text-white'
                                    : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                                    }`}
                                >
                                  {proc.codigo}
                                </span>
                                {isSelected ? (
                                  <span className="flex items-center gap-1 text-[11px] font-bold text-brand-red dark:text-red-400">
                                    <Check className="h-4 w-4" /> Seleccionado
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-muted-foreground font-medium">
                                    {proc.version || 'v1.0'}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                                {proc.nombre}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 dark:bg-slate-900/40 text-center">
                        <p className="text-xs text-muted-foreground">
                          No hay procedimientos activos y principales en esta página.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 3. Formatos digitales del procedimiento (justo después de elegirlo) */}
            {procedimientoDestinoSel && formatosCargados && formatosRegistro.length === 0 && (
              <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-border bg-white px-4 py-3 text-sm text-brand-slate">
                <Layers className="h-4 w-4 shrink-0 text-brand-slate" />
                <span className="flex-1">
                  Este procedimiento no tiene formatos para llenar al registrar. Describe tu requerimiento en el detalle.
                </span>
                {tienePermiso('procedimientos.editar') && (
                  <Link to={`/inicio/procesos/editar/${procedimientoDestinoSel.id}`} className="font-semibold text-brand-red hover:text-brand-red-dark">
                    Agregar formatos
                  </Link>
                )}
              </div>
            )}
            <FormatosEnFormulario
              formatos={formatosRegistro}
              valores={valoresFormatos}
              errores={erroresFormatos}
              contexto={contextoFormato}
              titulo="3. Formulario del procedimiento"
              onChange={(id, v) => {
                setValoresFormatos((prev) => ({ ...prev, [id]: v }));
                if (erroresFormatos[id]) setErroresFormatos((prev) => ({ ...prev, [id]: undefined }));
                void autocompletarDesdeFormato(id, v);
              }}
            />

            {/* Detalle y sustento del requerimiento */}
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Layers className="h-4 w-4 text-brand-red" />
                  {formatosRegistro.length > 0 ? '4' : '3'}. Detalle y sustento del requerimiento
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
                    <Select value={prioridad} onValueChange={(v) => setPrioridad(v || 'MEDIA')}>
                      <SelectTrigger id="prioridad">
                        <SelectValue>
                          {prioridad === 'URGENTE'
                            ? 'Urgente'
                            : prioridad === 'ALTA'
                              ? 'Alta'
                              : prioridad === 'BAJA'
                                ? 'Baja'
                                : 'Media'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="BAJA">Baja</SelectItem>
                        <SelectItem value="MEDIA">Media</SelectItem>
                        <SelectItem value="ALTA">Alta</SelectItem>
                        <SelectItem value="URGENTE">Urgente</SelectItem>
                      </SelectContent>
                    </Select>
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
