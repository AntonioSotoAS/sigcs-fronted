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
  ClipboardList,
  Loader2,
  Building2,
  GitBranch,
  Send,
  Layers,
  Laptop,
  PackageCheck,
  Users2,
  CheckCircle2,
  Check,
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

  const { data: areas = [] } = useGetAreasQuery();
  const { data: procedimientosData } = useGetProcedimientosQuery();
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

  // Helper para normalizar texto eliminando tildes y mayúsculas
  const normalizeStr = (str?: string) =>
    (str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  // Las 3 Áreas de Apoyo Institucional oficiales del SIGCS (ISO 9001)
  const areasDestinoApoyo = useMemo(() => {
    return areas.filter((a) => {
      if (a.id === 1 || a.id === 8 || a.id === 9) return true;
      const n = normalizeStr(a.nombre);
      return (
        n.includes('informat') ||
        n.includes('logistic') ||
        n.includes('gestion humana') ||
        (n.includes('humana') && !n.includes('sala'))
      );
    });
  }, [areas]);

  // Shortcut handler for the 3 main support pillars
  const handleSelectPillar = (type: 'TI' | 'LOGISTICA' | 'RRHH', specificReason?: string) => {
    let matchedArea = null;
    if (type === 'TI') {
      matchedArea = areasDestinoApoyo.find((a) => {
        const n = normalizeStr(a.nombre);
        return a.id === 1 || n.includes('informat') || n.includes('tecnolog') || n.includes('sistema');
      });
    } else if (type === 'LOGISTICA') {
      matchedArea = areasDestinoApoyo.find((a) => {
        const n = normalizeStr(a.nombre);
        return a.id === 8 || n.includes('logistic') || n.includes('abastec');
      });
    } else if (type === 'RRHH') {
      matchedArea = areasDestinoApoyo.find((a) => {
        const n = normalizeStr(a.nombre);
        return a.id === 9 || n.includes('human') || n.includes('personal') || n.includes('recurso');
      });
    }

    if (matchedArea) {
      setSelectedAreaDestinoId(String(matchedArea.id));
      const procs = procedimientosList.filter(
        (p: any) => String(p.area?.id) === String(matchedArea.id) && p.activo
      );
      if (procs.length > 0) {
        setSelectedProcedimientoDestinoId(String(procs[0].id));
      } else {
        setSelectedProcedimientoDestinoId('');
      }
    }

    if (specificReason) {
      setAsunto(specificReason);
    }
  };

  const isTISelected = useMemo(() => {
    const area = areas.find((a) => String(a.id) === selectedAreaDestinoId);
    if (!area?.nombre) return false;
    const n = normalizeStr(area.nombre);
    return n.includes('informat') || n.includes('tecnolog') || n.includes('sistema');
  }, [areas, selectedAreaDestinoId]);

  const isLogisticaSelected = useMemo(() => {
    const area = areas.find((a) => String(a.id) === selectedAreaDestinoId);
    if (!area?.nombre) return false;
    const n = normalizeStr(area.nombre);
    return n.includes('logistic') || n.includes('abastec');
  }, [areas, selectedAreaDestinoId]);

  const isRRHHSelected = useMemo(() => {
    const area = areas.find((a) => String(a.id) === selectedAreaDestinoId);
    if (!area?.nombre) return false;
    const n = normalizeStr(area.nombre);
    return n.includes('human') || n.includes('personal') || n.includes('recurso');
  }, [areas, selectedAreaDestinoId]);

  // Auto-seleccionar Informática / TI por defecto si no es un área de apoyo válida
  useEffect(() => {
    if (areasDestinoApoyo.length > 0) {
      const isCurrentValid = areasDestinoApoyo.some((a) => String(a.id) === selectedAreaDestinoId);
      if (!isCurrentValid) {
        const tiArea = areasDestinoApoyo.find((a) => a.id === 1) || areasDestinoApoyo[0];
        setSelectedAreaDestinoId(String(tiArea.id));
      }
    }
  }, [areasDestinoApoyo, selectedAreaDestinoId]);

  // Auto-seleccionar primer procedimiento cuando cambia el área destino
  useEffect(() => {
    if (selectedAreaDestinoId && !selectedProcedimientoDestinoId && procedimientosList.length > 0) {
      const proc = procedimientosList.find(
        (p: any) => String(p.area?.id) === selectedAreaDestinoId && p.activo
      );
      if (proc) {
        setSelectedProcedimientoDestinoId(String(proc.id));
      }
    }
  }, [selectedAreaDestinoId, selectedProcedimientoDestinoId, procedimientosList]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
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

    try {
      const created = await createSolicitud({
        unidadGestionId: parseInt(selectedUnidadId, 10),
        procesoOrigenId: selectedProcesoOrigenId ? parseInt(selectedProcesoOrigenId, 10) : undefined,
        areaSolicitanteId: parseInt(selectedAreaSolicitanteId, 10),
        areaDestinoId: parseInt(selectedAreaDestinoId, 10),
        procedimientoDestinoId: selectedProcedimientoDestinoId ? parseInt(selectedProcedimientoDestinoId, 10) : undefined,
        asunto: asuntoVal,
        descripcion: descVal,
        prioridad,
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

        <div className="flex flex-1 flex-col gap-6 p-4 pt-8 max-w-5xl w-full mx-auto">
          <div>
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <ClipboardList className="h-6 w-6 text-red-700" />
              Generar Solicitud de Apoyo Institucional
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Selecciona el área de apoyo y el procedimiento correspondiente para radicar tu requerimiento con trazabilidad de calidad total.
            </p>
          </div>

          {/* Mapa Visual del Flujo Integral */}
          <FlujoIntegralBanner
            defaultExpanded={true}
            onSelectPillar={handleSelectPillar}
          />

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
                      <SelectValue placeholder="Selecciona Unidad...">
                        {selectedUnidadNombre || 'Selecciona Unidad...'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {unidades.map((u) => (
                        <SelectItem key={u.id} value={String(u.id)} label={u.nombre}>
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
                      <SelectValue placeholder="Selecciona Área...">
                        {selectedAreaSolicitanteNombre || 'Selecciona Área...'}
                      </SelectValue>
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
                </Field>
              </CardContent>
            </Card>

            {/* 2. Área Destino y Procedimiento Normado */}
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-red-700" />
                  2. ¿Hacia qué Área y Procedimiento va dirigida la solicitud?
                </CardTitle>
                <CardDescription className="text-xs">
                  Selecciona uno de los 3 pilares y elige el procedimiento específico normado para tu necesidad.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                {/* 3 Support Pillar Shortcut Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Informática / TI */}
                  <div
                    onClick={() => handleSelectPillar('TI')}
                    className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${isTISelected
                      ? 'border-blue-500 bg-blue-50/60 ring-2 ring-blue-300 shadow-sm dark:bg-blue-950/30'
                      : 'border-slate-200 hover:border-blue-300 hover:bg-blue-50/20'
                      }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded-lg bg-blue-600 text-white shadow-xs">
                            <Laptop className="h-4 w-4" />
                          </div>
                          <span className="font-bold text-sm text-blue-950 dark:text-blue-100">
                            Informática / TI
                          </span>
                        </div>
                        {isTISelected && <CheckCircle2 className="h-4 w-4 text-blue-600" />}
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">
                        Soporte técnico, cambio de clave, equipos e incidencias técnicas.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-blue-100 dark:border-blue-900/50">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectPillar('TI', 'Soporte técnico: Falla en equipo informático de Sala');
                        }}
                        className="text-[11px] font-medium bg-blue-100 hover:bg-blue-200 text-blue-800 px-2 py-0.5 rounded-md transition-colors"
                      >
                        • Soporte técnico
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectPillar('TI', 'Cambio y reseteo de clave de usuario SIJ');
                        }}
                        className="text-[11px] font-medium bg-blue-100 hover:bg-blue-200 text-blue-800 px-2 py-0.5 rounded-md transition-colors"
                      >
                        • Cambio de clave
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectPillar('TI', 'Mantenimiento y configuración de equipos de cómputo');
                        }}
                        className="text-[11px] font-medium bg-blue-100 hover:bg-blue-200 text-blue-800 px-2 py-0.5 rounded-md transition-colors"
                      >
                        • Equipos
                      </button>
                    </div>
                  </div>

                  {/* Logística */}
                  <div
                    onClick={() => handleSelectPillar('LOGISTICA')}
                    className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${isLogisticaSelected
                      ? 'border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-300 shadow-sm dark:bg-emerald-950/30'
                      : 'border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/20'
                      }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded-lg bg-emerald-600 text-white shadow-xs">
                            <PackageCheck className="h-4 w-4" />
                          </div>
                          <span className="font-bold text-sm text-emerald-950 dark:text-emerald-100">
                            Logística
                          </span>
                        </div>
                        {isLogisticaSelected && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">
                        Tóner, materiales, suministros de oficina y requerimientos patrimoniales.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-emerald-100 dark:border-emerald-900/50">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectPillar('LOGISTICA', 'Requerimiento de tóner para impresora de Sala');
                        }}
                        className="text-[11px] font-medium bg-emerald-100 hover:bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded-md transition-colors"
                      >
                        • Tóner
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectPillar('LOGISTICA', 'Solicitud de útiles y materiales de oficina');
                        }}
                        className="text-[11px] font-medium bg-emerald-100 hover:bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded-md transition-colors"
                      >
                        • Materiales
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectPillar('LOGISTICA', 'Requerimiento logístico y abastecimiento');
                        }}
                        className="text-[11px] font-medium bg-emerald-100 hover:bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded-md transition-colors"
                      >
                        • Requerimientos
                      </button>
                    </div>
                  </div>

                  {/* Gestión Humana */}
                  <div
                    onClick={() => handleSelectPillar('RRHH')}
                    className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${isRRHHSelected
                      ? 'border-orange-500 bg-orange-50/60 ring-2 ring-orange-300 shadow-sm dark:bg-orange-950/30'
                      : 'border-slate-200 hover:border-orange-300 hover:bg-orange-50/20'
                      }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded-lg bg-orange-600 text-white shadow-xs">
                            <Users2 className="h-4 w-4" />
                          </div>
                          <span className="font-bold text-sm text-orange-950 dark:text-orange-100">
                            Gestión Humana
                          </span>
                        </div>
                        {isRRHHSelected && <CheckCircle2 className="h-4 w-4 text-orange-600" />}
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">
                        Capacitación, competencias, personal de apoyo y bienestar institucional.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-orange-100 dark:border-orange-900/50">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectPillar('RRHH', 'Solicitud de capacitación en SGC ISO 9001');
                        }}
                        className="text-[11px] font-medium bg-orange-100 hover:bg-orange-200 text-orange-800 px-2 py-0.5 rounded-md transition-colors"
                      >
                        • Capacitación
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectPillar('RRHH', 'Requerimiento de personal y apoyo operativo');
                        }}
                        className="text-[11px] font-medium bg-orange-100 hover:bg-orange-200 text-orange-800 px-2 py-0.5 rounded-md transition-colors"
                      >
                        • Personal
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectPillar('RRHH', 'Evaluación y fortalecimiento de competencias');
                        }}
                        className="text-[11px] font-medium bg-orange-100 hover:bg-orange-200 text-orange-800 px-2 py-0.5 rounded-md transition-colors"
                      >
                        • Competencias
                      </button>
                    </div>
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
                        <SelectValue placeholder="Selecciona Área Destino...">
                          {selectedAreaDestinoNombre || 'Selecciona Área Destino...'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {areasDestinoApoyo.map((a) => (
                          <SelectItem key={a.id} value={String(a.id)}>
                            {a.nombre} {a.responsable ? `(Jefe: ${a.responsable.nombres} ${a.responsable.apellidoPaterno})` : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="procedimientoDestinoId">
                      Procedimiento Específico Normado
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
                      disabled={!selectedAreaDestinoId}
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
                  </Field>
                </div>

                {/* Selección Directa e Intuitiva de Procedimientos en Tarjetas */}
                {selectedAreaDestinoId && (
                  <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300">
                          <GitBranch className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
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
                                ? 'bg-red-50/90 border-red-600 ring-2 ring-red-500/20 shadow-xs dark:bg-red-950/40 dark:border-red-500'
                                : 'bg-white hover:bg-slate-50/80 border-slate-200 hover:border-slate-300 dark:bg-slate-900 dark:border-slate-800'
                                }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${isSelected
                                    ? 'bg-red-700 text-white'
                                    : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                                    }`}
                                >
                                  {proc.codigo}
                                </span>
                                {isSelected ? (
                                  <span className="flex items-center gap-1 text-[11px] font-bold text-red-700 dark:text-red-400">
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
                          Se aplicará automáticamente el flujo de atención y control de calidad institucional para {selectedAreaDestinoNombre}.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 3. Detalle y Sustento del Requerimiento */}
            <Card className="border shadow-xs">
              <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Layers className="h-4 w-4 text-red-700" />
                  3. Detalle y Sustento del Requerimiento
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

                {/* Banner de confirmación de flujo digital sin papel */}
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <p className="text-xs text-muted-foreground">
                    Al estar normado por el procedimiento institucional seleccionado, <strong className="text-slate-800 dark:text-slate-200">no se requiere adjuntar ni imprimir documentos físicos</strong>. Tu solicitud ingresará directamente a la bandeja del área y se firmará digitalmente al culminar la atención y dar conformidad.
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
