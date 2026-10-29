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
  Info,
  CheckCircle2,
  Download,
  FileText,
} from 'lucide-react';
import { useGetAreasQuery } from '@/modules/area/api/areaApi';
import { useGetProcedimientosQuery } from '@/modules/procedimiento/api/procedimientoApi';
import { useGetUnidadesGestionQuery } from '@/modules/unidad-gestion/api/unidadGestionApi';
import { useGetDocumentosByAreaQuery } from '@/modules/documento/api/documentoApi';
import { useCreateSolicitudMutation } from '@/modules/solicitud/api/solicitudApi';
import { useAppSelector } from '@/store/hooks';
import { FlujoIntegralBanner } from '@/components/flujo-integral-banner';
import { MediaFileUploader } from '@/components/media-file-uploader';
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
  const [archivoUrl, setArchivoUrl] = useState<string>('');
  const [archivoNombre, setArchivoNombre] = useState<string>('');

  const selectedAreaDestinoNum = selectedAreaDestinoId ? parseInt(selectedAreaDestinoId, 10) : undefined;
  const { data: areaDocumentos = [], isLoading: isLoadingDocs } = useGetDocumentosByAreaQuery(
    selectedAreaDestinoNum || 0,
    { skip: !selectedAreaDestinoNum }
  );

  const downloadableFiles = useMemo(() => {
    const list: Array<{
      docId: number;
      docCodigo: string;
      docNombre: string;
      docTipo?: string;
      filePath: string;
      fileName: string;
      fileExt: string;
      isWord: boolean;
      isPdf: boolean;
      isFormatoSoporte: boolean;
    }> = [];

    for (const doc of areaDocumentos) {
      if (!Array.isArray(doc.pathArchivos)) continue;
      for (const rawPath of doc.pathArchivos) {
        if (!rawPath || typeof rawPath !== 'string') continue;
        const rawFileName = rawPath.split('/').pop() || 'documento';
        const cleanName = rawFileName.replace(/^[a-f0-9-]{36}_/, '');
        const ext = cleanName.split('.').pop()?.toLowerCase() || '';
        const isWord = ext === 'docx' || ext === 'doc';
        const isPdf = ext === 'pdf';
        const upper = cleanName.toUpperCase();
        const isFormatoSoporte =
          upper.includes('SOLICITUD') ||
          upper.includes('ATENCI') ||
          upper.includes('ANEXO') ||
          upper.includes('BOLETA') ||
          upper.includes('FORMATO') ||
          upper.includes('SOPORTE');

        let displayTitle = cleanName
          .replace(/\.[^/.]+$/, '')
          .replace(/_+/g, ' ')
          .trim()
          .replace(/ATENCI__N/g, 'ATENCIÓN')
          .replace(/GESTIN/g, 'GESTIÓN');

        list.push({
          docId: doc.id,
          docCodigo: doc.codigo,
          docNombre: doc.nombre,
          docTipo: doc.tipoDocumento?.nombre,
          filePath: rawPath,
          fileName: displayTitle ? `${displayTitle}.${ext}` : cleanName,
          fileExt: ext.toUpperCase(),
          isWord,
          isPdf,
          isFormatoSoporte,
        });
      }
    }

    return list.sort((a, b) => {
      if (a.isFormatoSoporte && !b.isFormatoSoporte) return -1;
      if (!a.isFormatoSoporte && b.isFormatoSoporte) return 1;
      if (a.isWord && !b.isWord) return -1;
      if (!a.isWord && b.isWord) return 1;
      return 0;
    });
  }, [areaDocumentos]);

  const handleDownloadFile = (filePath: string, fileName: string) => {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    const cleanPath = filePath.startsWith('/') ? filePath : `/${filePath}`;
    const fullUrl = `http://${host}:3007${cleanPath}`;

    const link = document.createElement('a');
    link.href = fullUrl;
    link.setAttribute('download', fileName);
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Descargando: ${fileName}`);
  };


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

  const selectedProcedimientoDestinoNombre = useMemo(() => {
    const p = procedimientosDestinoDisponibles.find(
      (item: any) => String(item.id) === selectedProcedimientoDestinoId
    );
    return p ? `${p.nombre} (${p.codigo})` : undefined;
  }, [procedimientosDestinoDisponibles, selectedProcedimientoDestinoId]);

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
      const proc = procedimientosList.find(
        (p: any) => String(p.area?.id) === String(matchedArea.id) && p.activo
      );
      if (proc) {
        setSelectedProcedimientoDestinoId(String(proc.id));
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

  // Auto-seleccionar procedimiento estándar cuando cambia el área destino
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

        <div className="flex flex-1 flex-col gap-6 p-4 pt-8 max-w-5xl w-full mx-auto">
          <div>
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <ClipboardList className="h-6 w-6 text-red-700" />
              Generar Solicitud de Apoyo Institucional
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Registra una necesidad operativa hacia Logística, Informática o Gestión Humana con trazabilidad de calidad total.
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
                {/* 3 Support Pillar Shortcut Cards con diseño idéntico al diagrama oficial */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Informática / TI */}
                  <div
                    onClick={() => handleSelectPillar('TI')}
                    className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      isTISelected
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
                          handleSelectPillar('TI', 'Cambio de clave y restablecimiento de accesos institucionales');
                        }}
                        className="text-[11px] font-medium bg-blue-100 hover:bg-blue-200 text-blue-800 px-2 py-0.5 rounded-md transition-colors"
                      >
                        • Cambio de clave
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectPillar('TI', 'Requerimiento de equipo informático o periféricos');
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
                    className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      isLogisticaSelected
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
                    className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      isRRHHSelected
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
                        >
                          {selectedProcedimientoDestinoNombre ||
                            (selectedAreaDestinoId
                              ? 'Flujo estándar SGC (Automático si se omite)'
                              : 'Primero selecciona el área destino')}
                        </SelectValue>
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

                {/* Repositorio Oficial de Documentos y Formatos del Área Destino */}
                {selectedAreaDestinoId && (
                  <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                            Formatos y Documentos Oficiales para Descargar ({selectedAreaDestinoNombre || 'Área Destino'})
                          </h4>
                          <p className="text-[11px] text-muted-foreground">
                            Descarga el formato de soporte oficial, complétalo, fírmalo y luego adjúntalo en el Paso 3.
                          </p>
                        </div>
                      </div>
                      {downloadableFiles.length > 0 && (
                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                          {downloadableFiles.length} documento{downloadableFiles.length > 1 ? 's' : ''} disponible{downloadableFiles.length > 1 ? 's' : ''}
                        </Badge>
                      )}
                    </div>

                    {isLoadingDocs ? (
                      <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground justify-center">
                        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                        Cargando documentos oficiales del área...
                      </div>
                    ) : downloadableFiles.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {downloadableFiles.map((file, idx) => (
                          <div
                            key={`${file.docId}-${idx}`}
                            className={`p-3 rounded-lg border transition-all flex items-center justify-between gap-3 ${
                              file.isWord
                                ? 'bg-blue-50/40 border-blue-200 hover:border-blue-400 dark:bg-blue-950/20 dark:border-blue-900'
                                : file.isPdf
                                ? 'bg-red-50/30 border-red-200 hover:border-red-400 dark:bg-red-950/20 dark:border-red-900'
                                : 'bg-slate-50 border-slate-200 hover:border-slate-400 dark:bg-slate-900 dark:border-slate-800'
                            }`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div
                                className={`p-2 rounded-md shrink-0 text-white font-bold text-[10px] flex items-center justify-center ${
                                  file.isWord
                                    ? 'bg-blue-600'
                                    : file.isPdf
                                    ? 'bg-red-600'
                                    : 'bg-slate-600'
                                }`}
                              >
                                {file.fileExt || 'DOC'}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate" title={file.fileName}>
                                  {file.fileName}
                                </p>
                                <p className="text-[11px] text-muted-foreground truncate">
                                  {file.docCodigo} • {file.docNombre} {file.docTipo ? `(${file.docTipo})` : ''}
                                </p>
                              </div>
                            </div>

                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => handleDownloadFile(file.filePath, file.fileName)}
                              className={`shrink-0 text-xs font-medium gap-1.5 shadow-2xs ${
                                file.isWord
                                  ? 'bg-white hover:bg-blue-50 text-blue-700 border-blue-300 dark:bg-slate-800'
                                  : 'bg-white hover:bg-red-50 text-red-700 border-red-300 dark:bg-slate-800'
                              }`}
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Descargar</span>
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 dark:bg-slate-900/40 text-center">
                        <p className="text-xs text-muted-foreground">
                          No hay formatos o documentos adjuntos subidos para {selectedAreaDestinoNombre || 'esta área'}.
                          Puedes redactar los detalles directamente y adjuntar tu documento formal en el casillero de abajo.
                        </p>
                      </div>
                    )}

                    <div className="mt-3 p-2.5 rounded-lg bg-amber-50/80 border border-amber-200 dark:bg-amber-950/30 dark:border-amber-900/50 flex items-center gap-2">
                      <Info className="h-4 w-4 text-amber-700 shrink-0" />
                      <p className="text-xs text-amber-800 dark:text-amber-300">
                        <strong>Flujo SGC:</strong> 1. Descarga el formato de soporte &rarr; 2. Complétalo y fírmalo &rarr; 3. Adjúntalo abajo en el Paso 3 (<em>Documento de Sustento</em>).
                      </p>
                    </div>
                  </div>
                )}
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
                      value={asunto}
                      onChange={(e) => setAsunto(e.target.value)}
                      placeholder="ej. Requerimiento de 2 tóners negros para impresora del pool de secretaría"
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

                <div className="pt-2 border-t">
                  <MediaFileUploader
                    targetPath="solicitudes/sustentos"
                    label="Documento de Sustento o Requerimiento Formal (Opcional)"
                    description="Sube la solicitud formal en PDF, proveído u oficio que sustenta este requerimiento. Se guardará en /media/solicitudes/sustentos."
                    initialUrl={archivoUrl}
                    initialName={archivoNombre}
                    onFileUploaded={(data) => {
                      setArchivoUrl(data.url);
                      setArchivoNombre(data.originalName);
                    }}
                    onFileRemoved={() => {
                      setArchivoUrl('');
                      setArchivoNombre('');
                    }}
                  />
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
