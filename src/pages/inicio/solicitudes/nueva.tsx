import { useState, useMemo, useEffect } from 'react';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ClipboardList,
  Loader2,
  Building2,
  GitBranch,
  Send,
  Layers,
  Laptop,
  PackageCheck,
  Users2,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { useGetAreasQuery } from '@/modules/area/api/areaApi';
import { useGetProcedimientosQuery } from '@/modules/procedimiento/api/procedimientoApi';
import { useGetUnidadesGestionQuery } from '@/modules/unidad-gestion/api/unidadGestionApi';
import { useCreateSolicitudMutation } from '@/modules/solicitud/api/solicitudApi';
import { useAppSelector } from '@/store/hooks';
import { FlujoIntegralBanner } from '@/components/flujo-integral-banner';
import toast from 'react-hot-toast';

export function SolicitudesNuevaPage() {
  const navigate = useNavigate();
  const currentUser = useAppSelector((state) => state.auth.user);

  // Active Unidad de Gestión
  const activeUnidadRaw = localStorage.getItem('active_unidad_gestion');
  const activeUnidad = activeUnidadRaw ? JSON.parse(activeUnidadRaw) : null;

  const { data: areas = [], isLoading: isLoadingAreas } = useGetAreasQuery();
  const { data: procedimientosData, isLoading: isLoadingProcs } = useGetProcedimientosQuery();
  const { data: unidades = [] } = useGetUnidadesGestionQuery();

  const procedimientosList = useMemo(() => {
    if (Array.isArray(procedimientosData)) return procedimientosData;
    if (procedimientosData && Array.isArray((procedimientosData as any).items)) {
      return (procedimientosData as any).items;
    }
    return [];
  }, [procedimientosData]);

  const [createSolicitud, { isLoading: isSubmitting }] = useCreateSolicitudMutation();

  const [selectedUnidadId, setSelectedUnidadId] = useState<string>(
    activeUnidad ? String(activeUnidad.id) : '1'
  );
  const [selectedProcesoOrigenId, setSelectedProcesoOrigenId] = useState<string>('');
  const [selectedAreaSolicitanteId, setSelectedAreaSolicitanteId] = useState<string>(
    currentUser?.area?.id ? String(currentUser.area.id) : ''
  );
  const [selectedAreaDestinoId, setSelectedAreaDestinoId] = useState<string>('');
  const [selectedProcedimientoDestinoId, setSelectedProcedimientoDestinoId] = useState<string>('');
  const [prioridad, setPrioridad] = useState<string>('MEDIA');
  const [asunto, setAsunto] = useState<string>('');
  const [descripcion, setDescripcion] = useState<string>('');

  // Procedimientos filtrados según el área destino seleccionada
  const procedimientosDestinoDisponibles = useMemo(() => {
    if (!selectedAreaDestinoId) return [];
    return procedimientosList.filter(
      (p: any) => String(p.area?.id) === selectedAreaDestinoId && p.activo
    );
  }, [procedimientosList, selectedAreaDestinoId]);

  // Procesos de origen sustantivos (ej. Vista de la Causa, Mesa de Partes, etc.)
  const procesosOrigenDisponibles = useMemo(() => {
    return procedimientosList.filter((p: any) => p.esPrincipal && p.activo);
  }, [procedimientosList]);

  // Auto-seleccionar proceso de origen de referencia (ej. Vista de la Causa)
  useEffect(() => {
    if (!selectedProcesoOrigenId && procesosOrigenDisponibles.length > 0) {
      const vistaCausa = procesosOrigenDisponibles.find((p: any) =>
        p.nombre?.toLowerCase().includes('vista') || p.nombre?.toLowerCase().includes('causa')
      );
      if (vistaCausa) {
        setSelectedProcesoOrigenId(String(vistaCausa.id));
      } else {
        setSelectedProcesoOrigenId(String(procesosOrigenDisponibles[0].id));
      }
    }
  }, [procesosOrigenDisponibles, selectedProcesoOrigenId]);

  // Auto-seleccionar área solicitante (Segunda Sala Civil o la del usuario)
  useEffect(() => {
    if (!selectedAreaSolicitanteId && areas.length > 0) {
      const sala = areas.find((a) =>
        a.nombre?.toLowerCase().includes('sala') || a.nombre?.toLowerCase().includes('civil')
      );
      if (sala) {
        setSelectedAreaSolicitanteId(String(sala.id));
      }
    }
  }, [areas, selectedAreaSolicitanteId]);

  // Shortcut handler for the 3 main support pillars
  const handleSelectPillar = (type: 'TI' | 'LOGISTICA' | 'RRHH', specificReason?: string) => {
    let matchedArea = null;
    if (type === 'TI') {
      matchedArea = areas.find(
        (a) =>
          a.nombre.toLowerCase().includes('informát') ||
          a.nombre.toLowerCase().includes('tecnolog') ||
          a.nombre.toLowerCase().includes('sistemas')
      );
    } else if (type === 'LOGISTICA') {
      matchedArea = areas.find(
        (a) =>
          a.nombre.toLowerCase().includes('logíst') ||
          a.nombre.toLowerCase().includes('abastec')
      );
    } else if (type === 'RRHH') {
      matchedArea = areas.find(
        (a) =>
          a.nombre.toLowerCase().includes('humana') ||
          a.nombre.toLowerCase().includes('personal') ||
          a.nombre.toLowerCase().includes('recursos')
      );
    }

    if (matchedArea) {
      setSelectedAreaDestinoId(String(matchedArea.id));
      setSelectedProcedimientoDestinoId('');
    }

    if (specificReason) {
      setAsunto(specificReason);
    }
  };

  const isTISelected = useMemo(() => {
    const area = areas.find((a) => String(a.id) === selectedAreaDestinoId);
    return (
      area?.nombre.toLowerCase().includes('informát') ||
      area?.nombre.toLowerCase().includes('tecnolog') ||
      area?.nombre.toLowerCase().includes('sistemas')
    );
  }, [areas, selectedAreaDestinoId]);

  const isLogisticaSelected = useMemo(() => {
    const area = areas.find((a) => String(a.id) === selectedAreaDestinoId);
    return (
      area?.nombre.toLowerCase().includes('logíst') ||
      area?.nombre.toLowerCase().includes('abastec')
    );
  }, [areas, selectedAreaDestinoId]);

  const isRRHHSelected = useMemo(() => {
    const area = areas.find((a) => String(a.id) === selectedAreaDestinoId);
    return (
      area?.nombre.toLowerCase().includes('humana') ||
      area?.nombre.toLowerCase().includes('personal') ||
      area?.nombre.toLowerCase().includes('recursos')
    );
  }, [areas, selectedAreaDestinoId]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const asunto = (formData.get('asunto') as string)?.trim();
    const descripcion = (formData.get('descripcion') as string)?.trim();
    const archivoUrl = (formData.get('archivoUrl') as string)?.trim();
    const archivoNombre = (formData.get('archivoNombre') as string)?.trim();

    if (!selectedUnidadId || !selectedAreaSolicitanteId || !selectedAreaDestinoId) {
      toast.error('Por favor selecciona la Unidad y el Área Destino.');
      return;
    }

    if (!asunto || !descripcion) {
      toast.error('El asunto y la descripción son obligatorios.');
      return;
    }

    try {
      const created = await createSolicitud({
        unidadGestionId: parseInt(selectedUnidadId, 10),
        procesoOrigenId: selectedProcesoOrigenId ? parseInt(selectedProcesoOrigenId, 10) : undefined,
        areaSolicitanteId: parseInt(selectedAreaSolicitanteId, 10),
        areaDestinoId: parseInt(selectedAreaDestinoId, 10),
        procedimientoDestinoId: selectedProcedimientoDestinoId ? parseInt(selectedProcedimientoDestinoId, 10) : undefined,
        asunto,
        descripcion,
        prioridad,
        archivoUrl: archivoUrl || undefined,
        archivoNombre: archivoNombre || undefined,
      }).unwrap();

      toast.success(`Solicitud ${created.codigo} radicada exitosamente.`);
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
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 border-b px-4">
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
        </header>

        <div className="flex flex-1 flex-col gap-6 p-4 pt-8 max-w-4xl w-full mx-auto">
          <div>
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <ClipboardList className="h-6 w-6 text-red-700" />
              Generar Solicitud de Apoyo Institucional
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Registra una necesidad operativa hacia Logística, Informática o Gestión Humana con trazabilidad de calidad total.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 1. Contexto de Origen */}
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-red-700" />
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
                  <Select value={selectedUnidadId} onValueChange={(v) => setSelectedUnidadId(v || '')}>
                    <SelectTrigger id="unidadGestionId" className="w-full">
                      <SelectValue placeholder="Selecciona Unidad..." />
                    </SelectTrigger>
                    <SelectContent>
                      {unidades.map((u) => (
                        <SelectItem key={u.id} value={String(u.id)}>
                          {u.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="areaSolicitanteId">Área Solicitante *</FieldLabel>
                  <Select
                    value={selectedAreaSolicitanteId}
                    onValueChange={(v) => setSelectedAreaSolicitanteId(v || '')}
                  >
                    <SelectTrigger id="areaSolicitanteId" className="w-full">
                      <SelectValue placeholder="Selecciona Área..." />
                    </SelectTrigger>
                    <SelectContent>
                      {areas.map((a) => (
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
                  >
                    <SelectTrigger id="procesoOrigenId" className="w-full">
                      <SelectValue placeholder="ej. Vista de la Causa" />
                    </SelectTrigger>
                    <SelectContent>
                      {procesosOrigenDisponibles.map((p: any) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          {p.nombre} ({p.codigo})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </CardContent>
            </Card>

            {/* 2. Área Destino (3 Pilares de Apoyo) */}
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-red-700" />
                  2. ¿Hacia qué Área de Apoyo va dirigida la solicitud?
                </CardTitle>
                <CardDescription className="text-xs">
                  Selecciona directamente uno de los 3 pilares o elige el área en la lista.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                {/* 3 Support Pillar Shortcut Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div
                    onClick={() => handleSelectPillar('TI')}
                    className="p-3.5 rounded-lg border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 cursor-pointer transition-all flex flex-col justify-between"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-2 rounded bg-blue-100 text-blue-700">
                        <Laptop className="h-4 w-4" />
                      </div>
                      <span className="font-bold text-sm text-foreground">Informática / TI</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Soporte técnico, cambio de clave, equipos, incidencias técnicas.
                    </p>
                  </div>

                  <div
                    onClick={() => handleSelectPillar('LOGISTICA')}
                    className="p-3.5 rounded-lg border-2 border-slate-200 hover:border-amber-500 hover:bg-amber-50/50 cursor-pointer transition-all flex flex-col justify-between"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-2 rounded bg-amber-100 text-amber-700">
                        <PackageCheck className="h-4 w-4" />
                      </div>
                      <span className="font-bold text-sm text-foreground">Logística</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Tóner, útiles de oficina, papelería, mobiliario, materiales.
                    </p>
                  </div>

                  <div
                    onClick={() => handleSelectPillar('RRHH')}
                    className="p-3.5 rounded-lg border-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/50 cursor-pointer transition-all flex flex-col justify-between"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-2 rounded bg-purple-100 text-purple-700">
                        <Users2 className="h-4 w-4" />
                      </div>
                      <span className="font-bold text-sm text-foreground">Gestión Humana</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Capacitación, competencias, personal de apoyo, bienestar.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <Field>
                    <FieldLabel htmlFor="areaDestinoId">Área Destino Seleccionada *</FieldLabel>
                    <Select
                      value={selectedAreaDestinoId}
                      onValueChange={(v) => {
                        setSelectedAreaDestinoId(v || '');
                        setSelectedProcedimientoDestinoId('');
                      }}
                    >
                      <SelectTrigger id="areaDestinoId" className="w-full font-medium">
                        <SelectValue placeholder="Selecciona Área Destino..." />
                      </SelectTrigger>
                      <SelectContent>
                        {areas.map((a) => (
                          <SelectItem key={a.id} value={String(a.id)}>
                            {a.nombre} {a.responsable ? `(Jefe: ${a.responsable.nombres} ${a.responsable.apellidoPaterno})` : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="procedimientoDestinoId">
                      Procedimiento Específico (Opcional)
                    </FieldLabel>
                    <Select
                      value={selectedProcedimientoDestinoId}
                      onValueChange={(v) => setSelectedProcedimientoDestinoId(v || '')}
                      disabled={!selectedAreaDestinoId}
                    >
                      <SelectTrigger id="procedimientoDestinoId" className="w-full">
                        <SelectValue
                          placeholder={
                            selectedAreaDestinoId
                              ? 'Flujo estándar SGC (Automático si se omite)'
                              : 'Primero selecciona el área destino'
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {procedimientosDestinoDisponibles.map((p: any) => (
                          <SelectItem key={p.id} value={String(p.id)}>
                            {p.nombre} ({p.codigo})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
              </CardContent>
            </Card>

            {/* 3. Detalle del Requerimiento */}
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Layers className="h-4 w-4 text-red-700" />
                  3. Detalle y Sustento del Requerimiento
                </CardTitle>
                <CardDescription className="text-xs">
                  Especifica concretamente qué necesitas para que el área atienda tu pedido con precisión.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Field className="md:col-span-3">
                    <FieldLabel htmlFor="asunto">Asunto del Requerimiento *</FieldLabel>
                    <Input
                      id="asunto"
                      name="asunto"
                      placeholder="ej. Requerimiento de 2 tóners negros para impresora del pool de secretaría"
                      maxLength={255}
                      required
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="prioridad">Prioridad</FieldLabel>
                    <Select value={prioridad} onValueChange={(v) => setPrioridad(v || 'MEDIA')}>
                      <SelectTrigger id="prioridad">
                        <SelectValue />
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
                    placeholder="Detalla los ítems requeridos, la justificación de la necesidad o la falla experimentada..."
                    rows={4}
                    required
                  />
                </Field>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
                  <Field>
                    <FieldLabel htmlFor="archivoNombre">Nombre del Sustento / Adjunto (Opcional)</FieldLabel>
                    <Input
                      id="archivoNombre"
                      name="archivoNombre"
                      placeholder="ej. Solicitud_Firmada_SegundaSala.pdf"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="archivoUrl">URL / Archivo de Sustento (Opcional)</FieldLabel>
                    <Input
                      id="archivoUrl"
                      name="archivoUrl"
                      placeholder="ej. /api/media/documentos/requerimiento.pdf"
                    />
                  </Field>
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
                className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold px-6 shadow-sm"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Enviar Solicitud
              </Button>
            </div>
          </form>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
