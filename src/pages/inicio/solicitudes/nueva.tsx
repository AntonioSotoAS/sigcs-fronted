import { SelectBuscable } from '@/components/ui/select-buscable';
import { ClipboardPlusIcon, EyeIcon } from "lucide-react"
import { PageHeader } from "@/components/ui/page-header"
import { AppTopbar } from "@/components/app-topbar"
import { useState, useMemo, useRef } from 'react';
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
  FileSignature,
} from 'lucide-react';
import { skipToken } from '@reduxjs/toolkit/query';

import {
  useGetAreasGestionQuery,
} from '@/modules/area/api/areaApi';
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
import { useGetServiciosApoyoQuery, useGetOpcionesServicioQuery } from '@/modules/servicio-apoyo/servicioApoyoApi';
import { SelectorProcedimientoDerivacion } from '@/components/solicitudes/SelectorProcedimientoDerivacion';
import { cn } from '@/lib/utils';
import { FormatoDinamico } from '@/formatos/FormatoDinamico';
import { cargarFormato, useFormatoDef, validarFormato } from '@/formatos/registro';
import { fusionarValores } from '@/formatos/prefill';
import { useContextoFormato } from '@/formatos/contexto';
import type { ErroresFormato } from '@/formatos/tipos';
import { useCrearRegistroMutation, type RegistroFormato } from '@/modules/formato/api/formatoApi';
import { DocumentoImprimible } from '@/formatos/FormatoDinamico';
import { encontrarHoja } from '@/formatos/snapshot';
import { esperarHoja, useFirmaPJ } from '@/components/formatos/useFirmaPJ';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAppSelector } from '@/store/hooks';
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
  const [selectedAreaSolicitanteId, setSelectedAreaSolicitanteId] = useState<string>(
    currentUser?.area?.id ? String(currentUser.area.id) : ''
  );
  const areasSolicitantesDisponibles = isSuperAdmin
    ? areas
    : areas.filter(
      (area) => area.id === currentUser?.area?.id,
    );
  const mostrarOrigen = !currentUser?.area?.id;
  const n = (num: number) => (mostrarOrigen ? num : num - 1);
  const [selectedAreaDestinoId, setSelectedAreaDestinoId] = useState<string>('');
  const [servicioId, setServicioId] = useState<string>('');
  const [opcionId, setOpcionId] = useState<string>('');
  const [procedimientoId, setProcedimientoId] = useState<string>('');

  // Jefe de área: elige el procedimiento y llena sus formatos.
  // Trabajador: formulario estándar con un servicio; pasa primero por su jefe.
  const areaSolicitanteSel = areas.find((a) => String(a.id) === selectedAreaSolicitanteId);
  const jefeArea = areaSolicitanteSel?.responsable ?? null;
  const esJefe = isSuperAdmin || (!!currentUser?.id && jefeArea?.id === currentUser.id);
  const nombreJefe = jefeArea ? `${jefeArea.nombres ?? ''} ${jefeArea.apellidoPaterno ?? ''}`.trim() : '';
  const [asunto, setAsunto] = useState<string>('');
  const [descripcion, setDescripcion] = useState<string>('');
  const solicitudBorrador = useMemo(
    () => ({
      asunto,
      descripcion,
      fechaSolicitud: new Date().toISOString(),
      solicitante: currentUser
        ? { nombres: currentUser.nombres, apellidoPaterno: currentUser.apellidoPaterno, apellidoMaterno: currentUser.apellidoMaterno }
        : undefined,
      areaSolicitante: currentUser?.area ? { nombre: currentUser.area.nombre } : undefined,
    }),
    [asunto, descripcion, currentUser],
  );


  // Áreas de apoyo a las que se puede pedir (no la propia: un área de apoyo pide a otras)
  const areasDestinoApoyo = areas.filter(
    (area) => area.tipoGestion === 'APOYO' && String(area.id) !== selectedAreaSolicitanteId,
  );

  const { currentData: servicios = [], isFetching: cargandoServicios } = useGetServiciosApoyoQuery(
    gestionId !== null && selectedAreaDestinoId
      ? { unidadGestionId: gestionId, areaId: Number(selectedAreaDestinoId) }
      : skipToken,
  );
  const servicioSel = servicios.find((x) => String(x.id) === servicioId);
  // Opciones del servicio elegido (ej. Soporte → «Mi PC no prende»): se elige una
  const { currentData: opcionesServicio = [] } = useGetOpcionesServicioQuery(
    gestionId && servicioSel ? { unidadGestionId: gestionId, servicioId: servicioSel.id } : skipToken,
  );
  const opcionSel = opcionesServicio.find((o) => String(o.id) === opcionId);

  // Formato digital de la opción: se llena aquí mismo y luego se firma con Firma PJ
  const formatoOpcion = opcionSel?.procedimiento ? opcionSel.formato : null;
  const [formatoValor, setFormatoValor] = useState<unknown>(undefined);
  const [formatoErrores, setFormatoErrores] = useState<ErroresFormato | undefined>();
  const [crearRegistro] = useCrearRegistroMutation();
  // Firma con Firma PJ al enviar (sin pasar por el detalle)
  const { firmar, cancelar: cancelarFirma } = useFirmaPJ();
  const [firmando, setFirmando] = useState<{ registro: RegistroFormato; titulo: string } | null>(null);
  const [mensajeFirma, setMensajeFirma] = useState('');
  const [verPrevia, setVerPrevia] = useState(false);
  const hojaFirma = useRef<HTMLDivElement>(null);
  const sesionFirma = useRef<string | null>(null);
  const firmaCancelada = useRef(false);
  const contextoFormato = useContextoFormato(solicitudBorrador, opcionSel?.procedimiento ?? null);
  // Valor inicial del formato: datos del usuario + lo que fija la opción (ej. casilla marcada)
  const { def: defFormatoOpcion } = useFormatoDef(formatoOpcion?.codigo, formatoOpcion?.revision);
  const formatoInicial = defFormatoOpcion
    ? fusionarValores(defFormatoOpcion.valoresIniciales(contextoFormato), opcionSel?.valoresFormato)
    : undefined;
  const formatoEfectivo = formatoValor ?? formatoInicial;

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
    const asuntoAuto = [opcionSel?.nombre ?? servicioSel?.nombre, selectedAreaDestinoNombre]
      .filter(Boolean)
      .join(' - ');
    const asuntoVal = (opcionSel ? asuntoAuto : '') || (formData.get('asunto') as string)?.trim() || asunto.trim() || asuntoAuto;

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

    // El formato de la opción se valida antes de crear la solicitud
    let formatoDef: Awaited<ReturnType<typeof cargarFormato>> = null;
    let formatoDatos: unknown;
    if (formatoOpcion) {
      formatoDef = await cargarFormato(formatoOpcion.codigo, formatoOpcion.revision);
      if (!formatoDef) {
        toast.error('El formato de esta opción aún no está digitalizado.');
        return;
      }
      formatoDatos = formatoEfectivo ?? fusionarValores(formatoDef.valoresIniciales(contextoFormato), opcionSel?.valoresFormato);
      const e = validarFormato(formatoDef, formatoDatos);
      setFormatoErrores(e ?? undefined);
      if (e) {
        toast.error('Revisa los campos marcados del formato.');
        return;
      }
    }

    try {
      const created = await createSolicitud({
        unidadGestionId: gestionId,
        areaSolicitanteId: parseInt(selectedAreaSolicitanteId, 10),
        // La opción puede enviar a otra área de apoyo
        areaDestinoId: opcionSel ? opcionSel.area.id : parseInt(selectedAreaDestinoId, 10),
        procedimientoDestinoId: esJefe ? Number(procedimientoId) : undefined,
        servicioId: servicioSel ? servicioSel.id : undefined,
        opcionServicioId: opcionSel ? opcionSel.id : undefined,
        asunto: asuntoVal,
        descripcion: descripcion.trim() || undefined,
      }).unwrap();

      // Se guarda el formato llenado (enviado) para que el solicitante lo firme de inmediato
      if (formatoOpcion && formatoDef) {
        try {
          const registro = await crearRegistro({
            procedimientoFormatoId: formatoOpcion.id,
            solicitudId: created.id,
            datos: formatoDatos,
            enviar: true,
            firmasRequeridas: formatoDef.meta.firmas,
          }).unwrap();
          // Se abre Firma PJ de inmediato para que el solicitante firme
          const requeridas = formatoDef.meta.firmas ?? [];
          const primera = requeridas[0];
          if (primera?.rol === 'SOLICITANTE') {
            const titulo = `${formatoOpcion.anexo ? `${formatoOpcion.anexo} · ` : ''}${formatoOpcion.nombre}`;
            firmaCancelada.current = false;
            setFirmando({ registro, titulo });
            setMensajeFirma('Abriendo Firma PJ…');
            try {
              await firmar({
                registro,
                titulo,
                requeridas,
                siguiente: primera,
                obtenerHoja: () => esperarHoja(() => encontrarHoja(hojaFirma.current)),
                onMensaje: setMensajeFirma,
                cancelado: () => firmaCancelada.current,
                onSesion: (id) => { sesionFirma.current = id; },
              });
              toast.success('Formato firmado con Firma PJ.');
            } catch (err) {
              toast.error(`${err instanceof Error ? err.message : 'No se completó la firma.'} Puedes firmarlo desde el detalle con «Firmar anexo».`, { duration: 8000 });
            } finally {
              setFirmando(null);
            }
          }
        } catch (err: any) {
          toast.error(err?.data?.message || 'La solicitud se creó, pero no se pudo guardar el formato. Llénalo en el detalle.');
        }
      }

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

          <form id="form-nueva-solicitud" onSubmit={handleSubmit} className="space-y-6">
            {/* 1. Contexto de Origen (oculto: se usa el área del usuario) */}
            {mostrarOrigen && (
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-brand-red" />
                      1. Contexto de Origen (Dónde surge la necesidad)
                    </CardTitle>
                    <CardDescription className="text-xs mt-0.5">
                      La unidad de gestión y el área desde donde haces el pedido.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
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
                    }}
                    opciones={areasSolicitantesDisponibles.map((a) => ({ value: String(a.id), label: a.nombre, icono: <Building2 /> }))}
                    placeholder="Selecciona el área"
                    placeholderBusqueda="Buscar área…"
                  />
                </Field>

              </CardContent>
            </Card>
            )}

            {/* 2. Área destino y servicio (trabajador) o procedimiento (jefe) */}
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-brand-red" />
                  {n(2)}. {esJefe ? '¿A qué área y procedimiento va dirigida?' : '¿Qué necesitas y de qué área?'}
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
                    onChange={(v) => { setSelectedAreaDestinoId(v); setServicioId(''); setOpcionId(''); setProcedimientoId(''); }}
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
                                if (String(sv.id) !== servicioId) setOpcionId('');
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

                    {/* Opciones del servicio elegido: se elige una (define procedimiento y formato) */}
                    {servicioSel && opcionesServicio.length > 0 && (
                      <div className="mt-3 rounded-[12px] border border-border bg-white p-3.5">
                        <p className="mb-2 text-sm font-semibold text-brand-ink">¿Qué ocurre? <span className="font-normal text-muted-foreground">Elige una opción</span></p>
                        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
                          {opcionesServicio.map((op) => {
                            const marcada = String(op.id) === opcionId;
                            return (
                              <label key={op.id} className={cn('flex cursor-pointer items-center gap-2.5 rounded-[10px] border px-3 py-2 text-sm transition-colors',
                                marcada ? 'border-brand-red/40 bg-red-50/60 text-brand-ink' : 'border-border hover:bg-muted/40')}>
                                <input type="radio" name="opcion-servicio" className="size-4 accent-[#A71100]" checked={marcada}
                                  onChange={() => { setOpcionId(String(op.id)); setFormatoValor(undefined); setFormatoErrores(undefined); }} />
                                {op.nombre}
                              </label>
                            );
                          })}
                        </div>
                        {opcionSel && (opcionSel.procedimiento || opcionSel.formato) && (
                          <p className="mt-2.5 text-xs text-muted-foreground">
                            {opcionSel.procedimiento && <>Se atenderá con <strong className="text-brand-ink">{opcionSel.procedimiento.nombre}</strong>{opcionSel.area.id !== servicioSel.area.id ? ` en ${opcionSel.area.nombre}` : ''}. </>}
                            {opcionSel.formato && <>Después de enviar, llena el formato <strong className="text-brand-ink">{opcionSel.formato.anexo ? `${opcionSel.formato.anexo} · ` : ''}{opcionSel.formato.nombre}</strong> en el detalle de la solicitud.</>}
                          </p>
                        )}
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
                  {n(3)}. Detalle y motivo del requerimiento
                </CardTitle>
                <CardDescription className="text-xs">
                  Describe puntualmente lo que requieres para que el área resuelva y cierre tu atención con total precisión.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <input type="hidden" name="asunto" value={asunto} />

                  <Field>
                    <FieldLabel htmlFor="descripcion">Descripción (opcional)</FieldLabel>
                    <Textarea
                      id="descripcion"
                      name="descripcion"
                      value={descripcion}
                      onChange={(e) => setDescripcion(e.target.value)}
                      placeholder="Agrega detalles que ayuden a atender tu pedido: ubicación, equipo, desde cuándo ocurre…"
                      rows={3}
                      maxLength={2000}
                    />
                  </Field>

                </div>

                {formatoOpcion && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-dashed border-brand-red/30 bg-red-50/40 p-3">
                    <div className="flex items-center gap-2 text-sm text-brand-ink">
                      <FileSignature className="h-4 w-4 shrink-0 text-brand-red" />
                      <span>
                        Se generará el <strong>{formatoOpcion.anexo ? `${formatoOpcion.anexo} · ` : ''}{formatoOpcion.nombre}</strong> con tus datos, listo para firmar.
                      </span>
                    </div>
                    <Button type="button" variant="outline" className="gap-2" onClick={() => setVerPrevia(true)}>
                      <EyeIcon className="h-4 w-4" />
                      Ver documento a firmar
                    </Button>
                  </div>
                )}

                {/* Banner de confirmación de flujo institucional */}
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <p className="text-xs text-muted-foreground">
                    La solicitud seguirá el procedimiento seleccionado y conservará su historial de atención, evidencias, firmas con Firma PJ y conformidad.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Formato digital: se autocompleta y no se muestra; solo aparece si falta algún dato al enviar */}
            {formatoOpcion && (formatoErrores || formatoValor !== undefined) && (
              <Card className="border shadow-xs">
                <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <FileSignature className="h-4 w-4 text-brand-red" />
                    {n(4)}. {formatoOpcion.anexo ? `${formatoOpcion.anexo} · ` : ''}{formatoOpcion.nombre}
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Falta completar algunos datos del formato. Corrígelos y vuelve a enviar.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4">
                  <FormatoDinamico codigo={formatoOpcion.codigo} revision={formatoOpcion.revision} modo="formulario"
                    valor={formatoEfectivo} errores={formatoErrores} contexto={contextoFormato}
                    onChange={(v) => { setFormatoValor(v); if (formatoErrores) setFormatoErrores(undefined); }} />
                  <div className="mt-4 flex justify-end">
                    <Button type="button" variant="outline" className="gap-2" onClick={() => setVerPrevia(true)}>
                      <EyeIcon className="h-4 w-4" />
                      Ver documento a firmar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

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
                disabled={isSubmitting || !!firmando}
                className="gap-2 font-semibold px-6 shadow-sm"
              >
                {isSubmitting || firmando ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : formatoOpcion ? (
                  <FileSignature className="h-4 w-4" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {formatoOpcion ? 'Enviar y firmar con Firma PJ' : 'Enviar solicitud'}
              </Button>
            </div>
          </form>
        </div>

        {/* Firma en curso: Firma PJ se abre en esta PC */}
        <Dialog open={!!firmando} onOpenChange={() => undefined}>
          <DialogContent className="sm:max-w-md" showCloseButton={false}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><FileSignature className="h-4 w-4 text-brand-red" />Firmando con Firma PJ</DialogTitle>
              <DialogDescription>{firmando?.titulo}</DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-3 py-3 text-sm">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-red" />
              <span>{mensajeFirma}</span>
            </div>
            <p className="text-xs text-muted-foreground">Completa la firma en la ventana de Firma PJ. Al guardar el documento firmado, vuelve solo al sistema.</p>
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" onClick={() => {
                firmaCancelada.current = true;
                if (sesionFirma.current) void cancelarFirma(sesionFirma.current);
              }}>Cancelar firma</Button>
            </div>
          </DialogContent>
        </Dialog>
        {/* Vista previa del documento que se firmará */}
        <Dialog open={verPrevia && !!formatoOpcion} onOpenChange={setVerPrevia}>
          <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-5xl">
            <DialogHeader>
              <DialogTitle>Vista previa del documento</DialogTitle>
              <DialogDescription>
                Así quedará el documento que firmarás con Firma PJ al enviar la solicitud.
              </DialogDescription>
            </DialogHeader>
            {formatoOpcion && (
              <DocumentoImprimible codigo={formatoOpcion.codigo} revision={formatoOpcion.revision}
                valor={formatoEfectivo} contexto={contextoFormato} mostrarBoton={false} />
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setVerPrevia(false)}>Cerrar</Button>
              <Button type="submit" form="form-nueva-solicitud" className="gap-2" disabled={isSubmitting || !!firmando}
                onClick={() => setVerPrevia(false)}>
                <FileSignature className="h-4 w-4" />
                Firmar con Firma PJ
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        {firmando && !firmando.registro.tienePdf && formatoOpcion && (
          <div ref={hojaFirma} aria-hidden className="pointer-events-none fixed top-0 -left-[10000px] w-[1200px] opacity-0">
            <DocumentoImprimible codigo={firmando.registro.codigo} revision={firmando.registro.revision}
              valor={firmando.registro.datos} contexto={contextoFormato} mostrarBoton={false} />
          </div>
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}
