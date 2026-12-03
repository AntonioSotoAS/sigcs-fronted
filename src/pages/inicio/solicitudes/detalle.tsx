import { FormatosSolicitudPanel } from "@/components/solicitudes/FormatosSolicitudPanel"
import { FlujoOrigenPanel } from "@/components/solicitudes/FlujoOrigenPanel"
import { AppTopbar } from "@/components/app-topbar"
import { esSuperadmin } from '@/modules/auth/utils/es-superadmin';
import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field, FieldLabel } from '@/components/ui/field';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  AlertCircle,
  CheckCircle2,
  Clock,
  History,
  FileText,
  UploadCloud,
  ArrowLeft,
  ChevronRight,
  User,
  ShieldCheck,
  Printer,
  PenTool,
  ClipboardCheck,
  CheckCircle,
  Layers,
  Paperclip,
} from 'lucide-react';
import {
  useGetSolicitudQuery,
  useDerivarSolicitudMutation,
  useIniciarAtencionMutation,
  useCompletarEtapaMutation,
  useDarConformidadMutation,
  useObservarSolicitudMutation,
  useSubirAdjuntoMutation,
  useDescargarAdjuntoMutation,
  useGetCandidatosDerivacionQuery,
} from '@/modules/solicitud/api/solicitudApi';
import { skipToken } from '@reduxjs/toolkit/query';
import { useGetRegistrosSolicitudQuery } from '@/modules/formato/api/formatoApi';

import {
  usePermisosGestion,
} from '@/modules/acceso-gestion/hooks/use-permisos-gestion';
import { SolicitudPdfModal } from '@/components/solicitud-pdf-modal';

import { useAppSelector } from '@/store/hooks';
import {
  useAccionesAtencion,
} from '@/modules/solicitud/hooks/use-acciones-atencion';
import toast from 'react-hot-toast';
import type { Solicitud } from '@/modules/solicitud/types';

/** Qué falta para avanzar y a quién le toca, en palabras simples. */
function SiguientePaso({ solicitud, usuarioId }: { solicitud: Solicitud; usuarioId?: number }) {
  const nombre = (u?: { nombres?: string; apellidoPaterno?: string } | null) =>
    u ? `${u.nombres ?? ''} ${u.apellidoPaterno ?? ''}`.trim() : '';
  const yo = (id?: number | null) => !!usuarioId && id === usuarioId;
  const jefeDestino = solicitud.areaDestino?.responsable;
  const jefeOrigen = solicitud.jefeSolicitante;

  let texto: string;
  let teToca = false;
  switch (solicitud.estado) {
    case 'PENDIENTE_APROBACION':
      teToca = yo(jefeOrigen?.id);
      texto = teToca ? 'Revisa la solicitud, elige el procedimiento y apruébala, obsérvala o recházala.' : `Espera la aprobación del jefe del área solicitante${jefeOrigen ? ` (${nombre(jefeOrigen)})` : ''}.`;
      break;
    case 'OBSERVADA_ORIGEN':
      teToca = yo(solicitud.solicitante?.id);
      texto = teToca ? 'Tu jefe observó la solicitud: corrígela y reenvíala.' : 'El solicitante debe corregir la solicitud observada por su jefe.';
      break;
    case 'DEVUELTA':
      teToca = yo(jefeOrigen?.id);
      texto = teToca ? 'El área destino te devolvió la solicitud: revísala y vuelve a enviarla.' : 'Devuelta al jefe del área solicitante para revisión.';
      break;
    case 'REGISTRADA':
    case 'PENDIENTE_DERIVACION':
      teToca = yo(jefeDestino?.id);
      texto = teToca ? 'Deriva la solicitud a un ingeniero de tu área.' : `El jefe de ${solicitud.areaDestino?.nombre ?? 'el área destino'} debe derivarla a un ingeniero.`;
      break;
    case 'ASIGNADA':
      teToca = yo(solicitud.asignadoA?.id);
      texto = teToca ? 'Inicia la atención.' : `${nombre(solicitud.asignadoA) || 'El ingeniero asignado'} debe iniciar la atención.`;
      break;
    case 'EN_ATENCION':
    case 'OBSERVADA':
      teToca = yo(solicitud.asignadoA?.id);
      texto = teToca
        ? 'Llena y firma tus anexos (Firmar todos) y pulsa «Finalizar atención».'
        : `${nombre(solicitud.asignadoA) || 'El ingeniero'} está atendiendo la solicitud.`;
      break;
    case 'EN_REVISION':
      teToca = yo(solicitud.solicitante?.id);
      texto = teToca ? 'La atención terminó: revisa y da tu conformidad u obsérvala.' : 'Espera la conformidad del solicitante.';
      break;
    case 'CERRADA':
    case 'CONFORME':
      texto = 'Solicitud cerrada con conformidad.';
      break;
    case 'RECHAZADA':
      texto = 'Solicitud rechazada por el jefe del área solicitante.';
      break;
    default:
      return null;
  }
  const cerrada = ['CERRADA', 'CONFORME', 'RECHAZADA'].includes(solicitud.estado);
  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${teToca ? 'border-brand-red/30 bg-red-50/60' : cerrada ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-200 bg-slate-50'}`}>
      <span className={`mt-0.5 rounded-md px-2 py-0.5 text-[11px] font-bold ${teToca ? 'bg-brand-red text-white' : cerrada ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
        {teToca ? 'Te toca' : cerrada ? 'Finalizada' : 'Ahora'}
      </span>
      <p className="text-sm text-slate-800">
        {texto}
        {teToca && <span className="text-muted-foreground"> Usa los botones de arriba.</span>}
      </p>
    </div>
  );
}

export function SolicitudesDetallePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const solicitudId = id ? parseInt(id, 10) : 0;

  const currentUser = useAppSelector((state) => state.auth.user);
  const { gestionId, tienePermiso } = usePermisosGestion();
  const { puedeIniciar, puedeCompletar } = useAccionesAtencion();

  const { data: solicitud, isLoading, isError, error: errorSolicitud, refetch: recargarSolicitud } = useGetSolicitudQuery(solicitudId, {
    skip: !solicitudId,
    pollingInterval: 10000,
  });
  const { data: registrosFormato = [] } = useGetRegistrosSolicitudQuery(solicitudId, { skip: !solicitudId });
  // Anexos que aún esperan la firma del ingeniero (se exige antes de enviar a conformidad)
  const anexosSinFirmaIngeniero = registrosFormato.filter(
    (r) => r.estado !== 'BORRADOR' && r.firmasRequeridas?.[r.firmas?.length ?? 0]?.rol === 'INGENIERO',
  );
  const [archivosFinalizar, setArchivosFinalizar] = useState<File[]>([]);
  const [finalizando, setFinalizando] = useState(false);

  // Mutations
  const [derivarSolicitud, { isLoading: isDerivando }] = useDerivarSolicitudMutation();
  const [iniciarAtencion, { isLoading: isIniciando }] = useIniciarAtencionMutation();
  const [completarEtapa, { isLoading: isCompletando }] = useCompletarEtapaMutation();
  const [darConformidad, { isLoading: isConformando }] = useDarConformidadMutation();
  const [observarSolicitud, { isLoading: isObservando }] = useObservarSolicitudMutation();
  const [subirAdjunto, { isLoading: isSubiendoAdjunto }] = useSubirAdjuntoMutation();

  // Dialog States
  const [modalDerivarOpen, setModalDerivarOpen] = useState(false);

  // Solo el jefe del área destino deriva a su personal (no el administrador de otra área).
  const esJefeDestino =
    esSuperadmin(currentUser) ||
    (!!currentUser?.id && solicitud?.areaDestino?.responsable?.id === currentUser.id);
  const puedeDerivar =
    esJefeDestino &&
    tienePermiso('solicitudes.derivar') &&
    solicitud?.unidadGestion.id === gestionId &&
    ['REGISTRADA', 'PENDIENTE_DERIVACION'].includes(
      solicitud?.estado ?? '',
    );

  const {
    currentData: candidatos = [],
    isFetching: cargandoCandidatos,
    isError: errorCandidatos,
    refetch: recargarCandidatos,
  } = useGetCandidatosDerivacionQuery(
    modalDerivarOpen && puedeDerivar
      ? solicitudId
      : skipToken,
    {
      refetchOnMountOrArgChange: true,
    },
  );

  const [modalCompletarOpen, setModalCompletarOpen] = useState(false);
  const [contextoCompletar, setContextoCompletar] = useState<{
    solicitudId: number;
    etapaId: number;
    ciclo: number;
  } | null>(null);

  const abrirCompletarEtapa = () => {
    if (
      !solicitud ||
      !puedeCompletar(solicitud) ||
      !solicitud.pasoActual
    ) {
      return;
    }

    setContextoCompletar({
      solicitudId: solicitud.id,
      etapaId: solicitud.pasoActual.id,
      ciclo: solicitud.ciclo,
    });

    setCompletarComentario('');
    setArchivosFinalizar([]);
    setModalCompletarOpen(true);
  };
  const [modalConformidadOpen, setModalConformidadOpen] = useState(false);
  const [modalObservarOpen, setModalObservarOpen] = useState(false);
  const [modalAdjuntoOpen, setModalAdjuntoOpen] = useState(false);
  const [modalFirmarAtencionOpen, setModalFirmarAtencionOpen] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [motivoFirmaAtencion, setMotivoFirmaAtencion] = useState('Atención y Solución Técnica del Requerimiento');
  const [cargoFirmanteAtencion, setCargoFirmanteAtencion] = useState('');
  const isFirmandoAtencion = false;

  // Form states for modals
  const [selectedIngenieroId, setSelectedIngenieroId] = useState<string>('');

  // Se autocompleta con el personal responsable del procedimiento; el jefe puede cambiarlo.
  const candidatoSugerido = candidatos.find((candidato) => candidato.sugerido);
  const valorIngeniero =
    selectedIngenieroId || (candidatoSugerido ? String(candidatoSugerido.id) : '');
  const candidatoSeleccionado = candidatos.find(
    (candidato) =>
      String(candidato.id) === valorIngeniero,
  );

  const [derivarComentario, setDerivarComentario] = useState<string>('');

  const [completarComentario, setCompletarComentario] = useState<string>('');

  const [contextoRevision, setContextoRevision] = useState<{
    solicitudId: number;
    etapaId: number;
    ciclo: number;
  } | null>(null);

  const [conformidadComentario, setConformidadComentario] = useState<string>('');
  const [observacionMotivo, setObservacionMotivo] = useState<string>('');

  const [archivoEvidencia, setArchivoEvidencia] = useState<File | null>(null);
  const [contextoEvidencia, setContextoEvidencia] = useState<{
    solicitudId: number;
    etapaId: number;
    ciclo: number;
  } | null>(null);

  const [descargarAdjunto] = useDescargarAdjuntoMutation();
  const [adjuntoDesc, setAdjuntoDesc] = useState<string>('');

  const puedeAdjuntarEvidencia =
    tienePermiso('solicitudes.adjuntar_evidencia') &&
    solicitud?.unidadGestion.id === gestionId &&
    solicitud?.asignadoA?.id === currentUser?.id &&
    solicitud?.estado === 'EN_ATENCION' &&
    solicitud.pasoActual?.estado === 'EN_PROCESO' &&
    ['EJECUCION', 'EVIDENCIA'].includes(
      solicitud.pasoActual.tipoPaso,
    ) &&
    (
      !solicitud.pasoActual.responsable ||
      solicitud.pasoActual.responsable.id === currentUser?.id
    );

  const abrirEvidencia = () => {
    if (
      !solicitud ||
      !puedeAdjuntarEvidencia ||
      !solicitud.pasoActual
    ) {
      return;
    }

    setContextoEvidencia({
      solicitudId: solicitud.id,
      etapaId: solicitud.pasoActual.id,
      ciclo: solicitud.ciclo,
    });

    setArchivoEvidencia(null);
    setAdjuntoDesc('');
    setModalAdjuntoOpen(true);
  };

  const esRevisionDelSolicitante =
    Boolean(currentUser) &&
    solicitud?.unidadGestion.id === gestionId &&
    solicitud?.solicitante.id === currentUser?.id &&
    solicitud?.estado === 'EN_REVISION' &&
    solicitud.pasoActual?.tipoPaso === 'CONFORMIDAD' &&
    solicitud.pasoActual.estado === 'EN_PROCESO';

  const puedeDarConformidad =
    esRevisionDelSolicitante &&
    tienePermiso('solicitudes.dar_conformidad');

  const puedeObservar =
    esRevisionDelSolicitante &&
    tienePermiso('solicitudes.observar');

  const abrirRevision = (
    accion: 'conformidad' | 'observar',
  ) => {
    const autorizado =
      accion === 'conformidad'
        ? puedeDarConformidad
        : puedeObservar;

    if (!autorizado || !solicitud?.pasoActual) {
      return;
    }

    setContextoRevision({
      solicitudId: solicitud.id,
      etapaId: solicitud.pasoActual.id,
      ciclo: solicitud.ciclo,
    });

    if (accion === 'conformidad') {
      setConformidadComentario('');
      setModalConformidadOpen(true);
    } else {
      setObservacionMotivo('');
      setModalObservarOpen(true);
    }
  };

  const revisionSigueVigente = () =>
    Boolean(
      solicitud &&
      contextoRevision &&
      contextoRevision.solicitudId === solicitud.id &&
      contextoRevision.etapaId === solicitud.pasoActual?.id &&
      contextoRevision.ciclo === solicitud.ciclo &&
      esRevisionDelSolicitante,
    );

  // Role permissions checks
  const isSuperAdmin = esSuperadmin(currentUser);

  const isJefeAreaDestino = useMemo(() => {
    if (!currentUser || !solicitud) return false;
    return (
      isSuperAdmin ||
      solicitud.areaDestino?.responsable?.id === currentUser.id
    );
  }, [currentUser, solicitud, isSuperAdmin]);

  const isAsignadoActual = useMemo(() => {
    if (!currentUser || !solicitud) return false;
    return isSuperAdmin || solicitud.asignadoA?.id === currentUser.id;
  }, [currentUser, solicitud, isSuperAdmin]);

  const isSolicitante = useMemo(() => {
    if (!currentUser || !solicitud) return false;
    return isSuperAdmin || solicitud.solicitante?.id === currentUser.id;
  }, [currentUser, solicitud, isSuperAdmin]);

  // Handlers
  const handleDerivar = async () => {
    if (
      !puedeDerivar ||
      cargandoCandidatos ||
      errorCandidatos ||
      !candidatoSeleccionado
    ) {
      toast.error('Selecciona un candidato válido para esta solicitud.');
      return;
    }

    try {
      await derivarSolicitud({
        id: solicitudId,
        data: {
          ingenieroId: candidatoSeleccionado.id,
          comentario: derivarComentario.trim() || undefined,
        },
      }).unwrap();
      toast.success('Solicitud derivada exitosamente.');
      setModalDerivarOpen(false);
      setDerivarComentario('');
      setSelectedIngenieroId('');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Error al derivar la solicitud.');
    }
  };

  const handleIniciarAtencion = async () => {
    if (!solicitud || !puedeIniciar(solicitud)) {
      toast.error('Esta solicitud no está disponible para iniciar.');
      return;
    }

    try {
      await iniciarAtencion({
        id: solicitud.id,
        data: { ciclo: solicitud.ciclo },
      }).unwrap();

      toast.success('Atención iniciada.');
    } catch (error: any) {
      toast.error(
        error?.data?.message || 'No se pudo iniciar la atención.',
      );
    }
  };

  const canSignAtencion = false; // Integración Firma PJ/ONPE pendiente.

  const handleFirmarAtencion = async () => { toast.error('La firma digital se habilitará al integrar Firma PJ/ONPE.'); };
  /**
   * «Finalizar atención»: completa en un solo paso la etapa de Atención y la de
   * Documentos y evidencias (las 9 etapas se mantienen). Los adjuntos son opcionales.
   */
  const handleCompletarEtapa = async () => {
    if (
      !solicitud ||
      !contextoCompletar ||
      !puedeCompletar(solicitud) ||
      contextoCompletar.solicitudId !== solicitud.id ||
      contextoCompletar.etapaId !== solicitud.pasoActual?.id ||
      contextoCompletar.ciclo !== solicitud.ciclo
    ) {
      toast.error('La etapa cambió o ya no está disponible. Cierra y vuelve a abrir el formulario.');
      return;
    }
    if (archivosFinalizar.some((f) => f.size > 10 * 1024 * 1024)) {
      toast.error('Cada archivo debe pesar como máximo 10 MB.');
      return;
    }
    if (anexosSinFirmaIngeniero.length > 0) {
      toast.error('Primero firma tus anexos con «Firmar todos» en Formatos del procedimiento.');
      return;
    }

    const comentario = completarComentario.trim() || undefined;
    const ciclo = contextoCompletar.ciclo;
    setFinalizando(true);
    try {
      let actual = solicitud;
      // 1) Atención
      if (actual.pasoActual?.tipoPaso === 'EJECUCION') {
        await completarEtapa({ id: actual.id, data: { etapaId: actual.pasoActual.id, ciclo, comentario } }).unwrap();
        const recargada = await recargarSolicitud();
        if (!recargada.data) throw new Error('No se pudo leer la solicitud actualizada.');
        actual = recargada.data;
      }
      // 2) Documentos y evidencias (opcionales) + avanzar a conformidad
      const etapaEvidencia = actual.pasoActual;
      if (etapaEvidencia?.tipoPaso === 'EVIDENCIA') {
        for (const file of archivosFinalizar) {
          await subirAdjunto({ id: actual.id, etapaId: etapaEvidencia.id, ciclo, file }).unwrap();
        }
        await completarEtapa({ id: actual.id, data: { etapaId: etapaEvidencia.id, ciclo, comentario } }).unwrap();
      }

      toast.success('Atención finalizada. Ahora el solicitante debe dar su conformidad.');
      setModalCompletarOpen(false);
      setContextoCompletar(null);
      setCompletarComentario('');
      setArchivosFinalizar([]);
    } catch (error: any) {
      toast.error(error?.data?.message || error?.message || 'No se pudo finalizar la atención.');
      void recargarSolicitud();
    } finally {
      setFinalizando(false);
    }
  };

  const handleDarConformidad = async () => {
    if (
      !puedeDarConformidad ||
      !contextoRevision ||
      !revisionSigueVigente()
    ) {
      toast.error(
        'La revisión cambió. Cierra y vuelve a abrir el formulario.',
      );
      return;
    }

    try {
      await darConformidad({
        id: contextoRevision.solicitudId,
        data: {
          ciclo: contextoRevision.ciclo,
          comentario: conformidadComentario.trim() || undefined,
        },
      }).unwrap();

      toast.success('Conformidad registrada. Solicitud cerrada.');
      setModalConformidadOpen(false);
      setContextoRevision(null);
      setConformidadComentario('');
    } catch (error: any) {
      toast.error(
        error?.data?.message ||
        'No se pudo registrar la conformidad.',
      );
    }
  };

  const handleObservar = async () => {
    if (
      !puedeObservar ||
      !contextoRevision ||
      !revisionSigueVigente()
    ) {
      toast.error(
        'La revisión cambió. Cierra y vuelve a abrir el formulario.',
      );
      return;
    }

    const motivo = observacionMotivo.trim();

    if (!motivo) {
      toast.error('Indica qué necesita corregirse.');
      return;
    }

    try {
      await observarSolicitud({
        id: contextoRevision.solicitudId,
        data: {
          ciclo: contextoRevision.ciclo,
          etapaId: contextoRevision.etapaId,
          motivo,
        },
      }).unwrap();

      toast.success(
        'Observación registrada. La atención vuelve al ingeniero.',
      );

      setModalObservarOpen(false);
      setContextoRevision(null);
      setObservacionMotivo('');
    } catch (error: any) {
      toast.error(
        error?.data?.message ||
        'No se pudo registrar la observación.',
      );
    }
  };

  const handleSubirAdjunto = async () => {
    if (
      !solicitud ||
      !puedeAdjuntarEvidencia ||
      !contextoEvidencia ||
      contextoEvidencia.solicitudId !== solicitud.id ||
      contextoEvidencia.etapaId !== solicitud.pasoActual?.id ||
      contextoEvidencia.ciclo !== solicitud.ciclo
    ) {
      toast.error(
        'La etapa cambió. Cierra y vuelve a abrir el formulario.',
      );
      return;
    }

    if (!archivoEvidencia) {
      toast.error('Selecciona un archivo.');
      return;
    }

    if (archivoEvidencia.size > 10 * 1024 * 1024) {
      toast.error('El archivo debe pesar como máximo 10 MB.');
      return;
    }

    try {
      await subirAdjunto({
        id: contextoEvidencia.solicitudId,
        etapaId: contextoEvidencia.etapaId,
        ciclo: contextoEvidencia.ciclo,
        file: archivoEvidencia,
        descripcion: adjuntoDesc.trim() || undefined,
      }).unwrap();

      toast.success('Evidencia registrada.');
      setModalAdjuntoOpen(false);
      setContextoEvidencia(null);
      setArchivoEvidencia(null);
      setAdjuntoDesc('');
    } catch (error: any) {
      toast.error(
        error?.data?.message || 'No se pudo subir la evidencia.',
      );
    }
  };

  const handleDescargarAdjunto = async (
    adjuntoId: number,
    nombre: string,
  ) => {
    try {
      const { url } = await descargarAdjunto({
        solicitudId,
        adjuntoId,
      }).unwrap();

      try {
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = nombre;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      toast.error('No se pudo descargar el archivo.');
    }
  };

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'PENDIENTE_APROBACION':
        return <Badge className="bg-sky-100 text-sky-800 border-sky-300">Por aprobar (jefe de área)</Badge>;
      case 'OBSERVADA_ORIGEN':
        return <Badge className="bg-orange-100 text-orange-800 border-orange-300">Observada por el jefe</Badge>;
      case 'DEVUELTA':
        return <Badge className="bg-orange-100 text-orange-800 border-orange-300">Devuelta por el área destino</Badge>;
      case 'RECHAZADA':
        return <Badge variant="destructive">Rechazada</Badge>;
      case 'PENDIENTE_DERIVACION':
      case 'REGISTRADA':
        return <Badge className="bg-amber-100 text-amber-800 border-amber-300">Derivado para su atención</Badge>;
      case 'EN_ATENCION':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-300">En Atención Técnica</Badge>;
      case 'EN_REVISION':
        return <Badge className="bg-purple-100 text-purple-800 border-purple-300">Esperando Conformidad</Badge>;
      case 'OBSERVADA':
        return <Badge variant="destructive">Observada</Badge>;
      case 'CONFORME':
      case 'CERRADA':
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300">Cerrada / Conforme</Badge>;
      default:
        return <Badge variant="secondary">{estado}</Badge>;
    }
  };

  const getEtapaEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'COMPLETADO':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
            <CheckCircle2 className="h-3 w-3" /> Completado
          </span>
        );
      case 'EN_PROCESO':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded animate-pulse">
            <Clock className="h-3 w-3" /> En Curso
          </span>
        );
      case 'OBSERVADO':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold text-brand-red bg-red-50 border border-red-200 px-2 py-0.5 rounded">
            <AlertCircle className="h-3 w-3" /> Observado
          </span>
        );
      case 'PENDIENTE':
      default:
        return (
          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
            Pendiente
          </span>
        );
    }
  };

  if (isLoading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex flex-col items-center justify-center h-96 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-brand-red" />
            <span className="text-sm text-muted-foreground">Cargando expediente de la solicitud...</span>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  if (isError || !solicitud) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="p-8 text-center text-destructive">
            <p>
              {(errorSolicitud as any)?.data?.message || 'Error al cargar la solicitud.'}
            </p>
            <Button variant="outline" onClick={() => navigate('/inicio/solicitudes')} className="mt-4">
              Volver a solicitudes
            </Button>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  // El ingeniero es quien recibió la derivación (responsable de la etapa de atención),
  // no quien tiene la solicitud mientras espera ser derivada.
  const ingenieroAsignado =
    solicitud.etapas?.find((e) => e.tipoPaso === 'EJECUCION')?.responsable ??
    (['ASIGNADA', 'EN_ATENCION'].includes(solicitud.estado) ? solicitud.asignadoA : null);
  const isClosed = solicitud.estado === 'CERRADA' || solicitud.estado === 'CONFORME' || solicitud.estado === 'RECHAZADA';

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
                  <BreadcrumbPage>{solicitud.codigo}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <Button variant="outline" size="sm" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/inicio/solicitudes'))} className="gap-1.5 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" />
            Bandeja
          </Button>
        </AppTopbar>

        <div className="flex flex-1 flex-col gap-6 p-4 pt-6 max-w-7xl w-full mx-auto">
          {/* Header Card */}
          <Card className="border shadow-xs">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="text-sm font-mono font-bold text-brand-red bg-red-50 border border-red-200 px-2.5 py-0.5 rounded">
                      {solicitud.codigo}
                    </code>
                    {getEstadoBadge(solicitud.estado)}
                  </div>
                  <h1 className="text-xl md:text-2xl font-bold text-foreground mt-2">
                    {solicitud.asunto}
                  </h1>
                </div>

                {/* Contextual Action Buttons */}
                {!isClosed && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      onClick={() => setPdfModalOpen(true)}
                      variant="outline"
                      className="gap-1.5 text-xs font-semibold bg-white text-slate-800 border-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-100 shadow-xs"
                    >
                      <Printer className="h-3.5 w-3.5 text-brand-red" />
                      Expediente PDF con Firmas
                    </Button>
                    {/* Jefe: Derivar */}
                    {puedeDerivar && (
                      <Button
                        onClick={() => setModalDerivarOpen(true)}
                        className="gap-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Derivar a Responsable
                      </Button>
                    )}

                    {/* Ingeniero: Iniciar Atención */}
                    {puedeIniciar(solicitud) && (
                      <Button
                        onClick={handleIniciarAtencion}
                        disabled={isIniciando}
                        className="gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs"
                      >
                        {isIniciando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Clock className="h-3.5 w-3.5" />}
                        Iniciar atención
                      </Button>
                    )}

                    {/* Ingeniero: Completar Etapa / Finalizar */}
                    {puedeCompletar(solicitud) && (
                      <Button
                        onClick={abrirCompletarEtapa}
                        className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {['EJECUCION', 'EVIDENCIA'].includes(solicitud.pasoActual?.tipoPaso ?? '') ? 'Finalizar atención' : 'Completar etapa'}
                      </Button>
                    )}

                    {/* Solicitante: Dar Conformidad u Observar */}
                    {puedeDarConformidad && (
                      <Button
                        onClick={() => abrirRevision('conformidad')}
                        className="bg-emerald-700 text-white hover:bg-emerald-800"
                      >
                        Dar conformidad
                      </Button>
                    )}

                    {puedeObservar && (
                      <Button
                        variant="destructive"
                        onClick={() => abrirRevision('observar')}
                      >
                        Observar atención
                      </Button>
                    )}
                  </div>
                )}

                {isClosed && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      onClick={() => setPdfModalOpen(true)}
                      className="gap-1.5 text-xs font-bold shadow-xs"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Expediente PDF con firmas
                    </Button>
                  </div>
                )}
              </div>

              {/* Description & Dates row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 text-xs">
                <div className="md:col-span-3 space-y-3">
                  {(solicitud.servicio || (solicitud.opcionesServicio?.length ?? 0) > 0) && (
                    <div>
                      <span className="font-semibold text-muted-foreground block mb-1">
                        {solicitud.servicio ? `Servicio: ${solicitud.servicio.nombre}` : 'Lo que reporta'}
                      </span>
                      {(solicitud.opcionesServicio?.length ?? 0) > 0 && (
                        <ul className="flex flex-wrap gap-1.5">
                          {solicitud.opcionesServicio!.map((o) => (
                            <li key={o} className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-medium text-brand-red-dark">
                              <CheckCircle2 className="h-3 w-3" />{o}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                  {solicitud.descripcion?.trim() ? (
                    <>
                      <span className="font-semibold text-muted-foreground block mb-1">Descripción:</span>
                      <p className="text-foreground/90 whitespace-pre-wrap leading-relaxed bg-muted/30 p-3 rounded-md border border-muted-foreground/10">
                        {solicitud.descripcion}
                      </p>
                    </>
                  ) : null}
                </div>
                <div className="space-y-2 border-l pl-4">
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Fecha Radicación</span>
                    <span className="font-semibold text-foreground">
                      {new Date(solicitud.fechaSolicitud).toLocaleDateString()} · {new Date(solicitud.fechaSolicitud).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {solicitud.fechaCierre && (
                    <div>
                      <span className="text-muted-foreground block text-[11px]">Fecha Cierre</span>
                      <span className="font-semibold text-emerald-700">
                        {new Date(solicitud.fechaCierre).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Responsable Actual</span>
                    <span className="font-semibold text-foreground">
                      {solicitud.asignadoA
                        ? `${solicitud.asignadoA.nombres} ${solicitud.asignadoA.apellidoPaterno}`
                        : 'Sin asignar'}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Siguiente paso: qué falta y a quién le toca */}
          <SiguientePaso solicitud={solicitud} usuarioId={currentUser?.id} />

          {/* Contenido organizado en pestañas */}
          <Tabs defaultValue="resumen" className="w-full">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
              <TabsList>
                <TabsTrigger value="resumen" className="gap-2 text-xs">
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  Resumen
                </TabsTrigger>
                <TabsTrigger value="etapas" className="gap-2 text-xs">
                  <Layers className="h-3.5 w-3.5" />
                  Etapas ({solicitud.etapas?.filter((e) => e.estado === 'COMPLETADO').length ?? 0}/{solicitud.etapas?.length ?? 0})
                </TabsTrigger>
                <TabsTrigger value="evidencias" className="gap-2 text-xs">
                  <FileText className="h-3.5 w-3.5" />
                  Evidencias ({solicitud.adjuntos?.length || 0})
                </TabsTrigger>
                <TabsTrigger value="trazabilidad" className="gap-2 text-xs">
                  <History className="h-3.5 w-3.5" />
                  Trazabilidad
                </TabsTrigger>
              </TabsList>
              <div className="flex gap-1.5">
                {puedeAdjuntarEvidencia && (
                  <Button size="sm" variant="outline" onClick={abrirEvidencia} className="gap-1.5 text-xs">
                    <UploadCloud className="h-3.5 w-3.5" />
                    Adjuntar evidencia
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => setPdfModalOpen(true)} className="gap-1.5 text-xs text-brand-red border-red-200 hover:bg-red-50">
                  <Printer className="h-3.5 w-3.5" />
                  Expediente PDF
                </Button>
              </div>
            </div>

            {/* Resumen: origen/destino, flujo del jefe solicitante y anexos */}
            <TabsContent value="resumen" className="space-y-6 pt-4">
              {/* Context Info (Origen vs Destino) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Origen */}
                <Card className="border shadow-xs">
                  <CardHeader className="bg-muted/30 py-2.5 px-4 border-b">
                    <CardTitle className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-brand-red" />
                      Origen del requerimiento
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Unidad de Gestión:</span>
                      <span className="font-semibold text-foreground">{solicitud.unidadGestion?.nombre}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Área Solicitante:</span>
                      <span className="font-semibold text-foreground">{solicitud.areaSolicitante?.nombre}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Proceso Sustantivo Origen:</span>
                      <span className="font-semibold text-foreground">{solicitud.procesoOrigen?.nombre || 'Operación General'}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-muted-foreground">Solicitado por:</span>
                      <span className="font-semibold text-foreground">
                        {solicitud.solicitante?.nombres} {solicitud.solicitante?.apellidoPaterno} ({solicitanteUsername(solicitud.solicitante)})
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Destino */}
                <Card className="border shadow-xs">
                  <CardHeader className="bg-muted/30 py-2.5 px-4 border-b">
                    <CardTitle className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                      <GitBranch className="h-3.5 w-3.5 text-brand-red" />
                      Destino y procedimiento SGC
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Área Destino:</span>
                      <span className="font-semibold text-foreground">{solicitud.areaDestino?.nombre}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Jefe del Área:</span>
                      <span className="font-semibold text-foreground">
                        {solicitud.areaDestino?.responsable
                          ? `${solicitud.areaDestino.responsable.nombres} ${solicitud.areaDestino.responsable.apellidoPaterno}`
                          : 'No asignado'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Procedimiento Normado:</span>
                      <span className="font-semibold text-foreground">
                        {solicitud.procedimientoDestino
                          ? `${solicitud.procedimientoDestino.nombre} (${solicitud.procedimientoDestino.codigo})`
                          : 'Por definir al derivar'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-muted-foreground">Ingeniero / Servidor Asignado:</span>
                      <span className="font-semibold text-blue-700">
                        {ingenieroAsignado
                          ? `${ingenieroAsignado.nombres} ${ingenieroAsignado.apellidoPaterno}`
                          : 'Pendiente de derivación'}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* FLUJO PREVIO AL ÁREA DE APOYO: jefe solicitante, trabajador, devolución */}
              <FlujoOrigenPanel solicitud={solicitud} />

              {/* FORMATOS DIGITALES DEL PROCEDIMIENTO (anexos llenados en el sistema) */}
              <FormatosSolicitudPanel solicitud={solicitud} />
            </TabsContent>

            {/* Etapas del flujo (las 9 etapas oficiales) */}
            <TabsContent value="etapas" className="pt-4">
              {/* Stepper / Flujo de Etapas (8 Pasos Oficiales) */}
              <Card className="border shadow-xs">
                <CardHeader className="bg-muted/30 py-3 px-4 border-b">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <GitBranch className="h-4 w-4 text-brand-red" />
                        Flujo de Ejecución del Procedimiento (8 Pasos Oficiales)
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Secuencia paso a paso de atención y auditoría institucional.
                      </CardDescription>
                    </div>
                    <span className="text-xs font-mono font-medium text-muted-foreground">
                      {solicitud.etapas?.filter((e) => e.estado === 'COMPLETADO').length} de {solicitud.etapas?.length || 0} pasos completados
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="space-y-3">
                    {(solicitud.etapas || []).map((etapa) => {
                      return (
                        <div
                          key={etapa.id}
                          className={`flex items-start gap-3.5 p-3.5 rounded-lg border transition-all ${etapa.estado === 'COMPLETADO'
                            ? 'bg-emerald-50/40 border-emerald-200 dark:bg-emerald-950/15'
                            : etapa.estado === 'EN_PROCESO'
                              ? 'bg-blue-50/50 border-blue-400 dark:bg-blue-950/25 shadow-[0_1px_2px_rgba(16,24,40,.04)] ring-1 ring-blue-300/60'
                              : etapa.estado === 'OBSERVADO'
                                ? 'bg-red-50/40 border-red-300'
                                : 'bg-muted/15 border-border/80 opacity-70'
                            }`}
                        >
                          <div className="flex flex-col items-center">
                            <div
                              className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold ${etapa.estado === 'COMPLETADO'
                                ? 'bg-emerald-600 text-white'
                                : etapa.estado === 'EN_PROCESO'
                                  ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                                  : etapa.estado === 'OBSERVADO'
                                    ? 'bg-red-600 text-white'
                                    : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                            >
                              {etapa.estado === 'COMPLETADO' ? '✓' : etapa.orden}
                            </div>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm text-foreground">
                                  {etapa.nombre}
                                </span>
                                <Badge variant="outline" className="text-[10px] font-normal">
                                  {etapa.tipoPaso}
                                </Badge>
                              </div>
                              {getEtapaEstadoBadge(etapa.estado)}
                            </div>

                            {etapa.descripcion && (
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {etapa.descripcion}
                              </p>
                            )}

                            {/* Responsable & Fechas */}
                            <div className="flex flex-wrap items-center gap-4 mt-2 text-[11px] text-muted-foreground">
                              {etapa.responsable && (
                                <span className="flex items-center gap-1 font-medium text-foreground">
                                  <User className="h-3 w-3 text-muted-foreground" />
                                  {etapa.responsable.nombres} {etapa.responsable.apellidoPaterno}
                                </span>
                              )}
                              {etapa.fechaInicio && (
                                <span>Inicio: {new Date(etapa.fechaInicio).toLocaleDateString()}</span>
                              )}
                              {etapa.fechaFinalizacion && (
                                <span className="text-emerald-700 font-medium">
                                  Completado: {new Date(etapa.fechaFinalizacion).toLocaleDateString()}
                                </span>
                              )}
                            </div>

                            {etapa.observacion && (
                              <div className="mt-2 text-xs bg-muted/60 p-2 rounded border border-muted-foreground/10">
                                <span className="font-semibold text-muted-foreground">Resultado / Detalle:</span>
                                <p className="text-foreground mt-0.5">{etapa.observacion}</p>
                              </div>
                            )}

                            {/* Documentos o evidencias adjuntas a esta etapa */}
                            {(() => {
                              const etapaAdjuntos = (solicitud.adjuntos || []).filter(
                                (a) =>
                                  a.etapa?.id === etapa.id ||
                                  (etapa.orden === 4 && a.tipo === 'DERIVACION') ||
                                  (etapa.orden === 1 && a.tipo === 'SOLICITUD') ||
                                  (etapa.orden === 7 && a.tipo === 'CONFORMIDAD')
                              );
                              if (etapaAdjuntos.length === 0) return null;
                              return (
                                <div className="mt-2.5 pt-2 border-t border-border/50 flex flex-wrap items-center gap-2">
                                  <span className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1">
                                    <Paperclip className="h-3 w-3" />
                                    Adjunto en Media:
                                  </span>
                                  {etapaAdjuntos.map((a) => (
                                    <Button
                                      key={a.id}
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        handleDescargarAdjunto(a.id, a.nombre)
                                      }
                                    >
                                      Descargar
                                    </Button>
                                  ))}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Evidencias */}
            <TabsContent value="evidencias" className="pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {(solicitud.adjuntos || []).length === 0 ? (
                  <div className="col-span-full p-8 text-center text-xs text-muted-foreground border rounded-lg bg-card">
                    No se han registrado archivos de evidencia o constancias para esta solicitud.
                  </div>
                ) : (
                  solicitud.adjuntos?.map((adj) => (
                    <div
                      key={adj.id}
                      className="p-3.5 rounded-lg border bg-card flex flex-col justify-between gap-3 shadow-xs"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <Badge variant="outline" className="text-[10px] font-semibold">
                            {adj.tipo}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(adj.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <h4 className="font-semibold text-xs text-foreground truncate" title={adj.nombre}>
                          {adj.nombre}
                        </h4>
                        {adj.descripcion && (
                          <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">
                            {adj.descripcion}
                          </p>
                        )}
                        <span className="text-[10px] text-muted-foreground block mt-2">
                          Subido por: {adj.subidoPor ? `${adj.subidoPor.nombres} ${adj.subidoPor.apellidoPaterno}` : 'Sistema'}
                        </span>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleDescargarAdjunto(adj.id, adj.nombre)
                        }
                      >
                        Descargar
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>

            {/* Trazabilidad: resultado para auditoría, movimientos y ficha resumen */}
            <TabsContent value="trazabilidad" className="space-y-6 pt-4">
              {/* Resultado para Auditoría SGC ISO 9001 (Panel Oficial según Diagrama) */}
              <Card className="border border-emerald-200 bg-emerald-50/40 dark:bg-emerald-950/20 shadow-xs">
                <CardHeader className="py-3 px-4 border-b border-emerald-200/60 bg-emerald-100/40 dark:bg-emerald-900/30">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-emerald-700" />
                      Resultado para auditoría (Control de Calidad ISO 9001)
                    </CardTitle>
                    <Badge variant="outline" className="border-emerald-300 text-emerald-800 bg-white dark:bg-slate-900 font-semibold text-[11px]">
                      Ficha Forense Oficial
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-emerald-100 dark:border-emerald-950 shadow-2xs">
                    <span className="text-[10px] font-bold text-slate-400 block mb-1">
                      Quién solicitó
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 block truncate">
                      {solicitud.solicitante?.nombres} {solicitud.solicitante?.apellidoPaterno}
                    </span>
                    <span className="text-[11px] text-muted-foreground block truncate">
                      {solicitud.areaSolicitante?.nombre}
                    </span>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-emerald-100 dark:border-emerald-950 shadow-2xs">
                    <span className="text-[10px] font-bold text-slate-400 block mb-1">
                      Qué área atendió
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 block truncate">
                      {solicitud.areaDestino?.nombre}
                    </span>
                    <span className="text-[11px] text-blue-700 font-medium block truncate">
                      {solicitud.procedimientoDestino?.codigo ?? 'Procedimiento por definir'}
                    </span>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-emerald-100 dark:border-emerald-950 shadow-2xs">
                    <span className="text-[10px] font-bold text-slate-400 block mb-1">
                      Quién recibió y derivó
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 block truncate">
                      {solicitud.areaDestino?.responsable
                        ? `${solicitud.areaDestino.responsable.nombres} ${solicitud.areaDestino.responsable.apellidoPaterno}`
                        : 'Jefatura de Área'}
                    </span>
                    <span className="text-[11px] text-muted-foreground block truncate">
                      Jefe de Área Responsable
                    </span>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-emerald-100 dark:border-emerald-950 shadow-2xs">
                    <span className="text-[10px] font-bold text-slate-400 block mb-1">
                      Documentos adjuntos
                    </span>
                    <span className="font-bold text-emerald-800 dark:text-emerald-300 block">
                      {solicitud.adjuntos?.length || 0} evidencia(s)
                    </span>
                    <span className="text-[11px] text-muted-foreground block truncate">
                      Informes, pecosas y actas
                    </span>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-emerald-100 dark:border-emerald-950 shadow-2xs">
                    <span className="text-[10px] font-bold text-slate-400 block mb-1">
                      Cuándo se cerró
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 block">
                      {solicitud.fechaCierre
                        ? new Date(solicitud.fechaCierre).toLocaleDateString()
                        : 'En atención'}
                    </span>
                    <span className="text-[11px] text-muted-foreground block">
                      {solicitud.fechaCierre ? 'Conforme SGC' : 'Plazo vigente'}
                    </span>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-emerald-100 dark:border-emerald-950 shadow-2xs">
                    <span className="text-[10px] font-bold text-slate-400 block mb-1">
                      Trazabilidad completa
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 block">
                      {solicitud.movimientos?.length || 0} eventos
                    </span>
                    <span className="text-[11px] text-emerald-700 font-semibold block">
                      Bitácora inmutable ✓
                    </span>
                  </div>
                </CardContent>
              </Card>
              <Card className="border shadow-xs">
                <CardHeader className="py-3 px-4 border-b bg-muted/30">
                  <CardTitle className="text-xs font-semibold text-muted-foreground">
                    Bitácora inmutable de movimientos y derivaciones
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 divide-y divide-border">
                  {(solicitud.movimientos || []).length === 0 ? (
                    <div className="p-6 text-center text-xs text-muted-foreground">
                      No hay movimientos registrados.
                    </div>
                  ) : (
                    solicitud.movimientos?.map((mov) => (
                      <div key={mov.id} className="p-4 flex items-start gap-3 hover:bg-muted/20 transition-colors">
                        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0 text-muted-foreground">
                          <History className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                            <div className="flex items-center gap-2">
                              <Badge className="text-[10px] font-mono py-0">{mov.tipoMovimiento}</Badge>
                              <span className="text-xs font-bold text-foreground">
                                {mov.usuarioOrigen ? `${mov.usuarioOrigen.nombres} ${mov.usuarioOrigen.apellidoPaterno}` : 'Sistema'}
                              </span>
                              {mov.usuarioDestino && (
                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                  <ChevronRight className="h-3 w-3" />
                                  {mov.usuarioDestino.nombres} {mov.usuarioDestino.apellidoPaterno}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] font-mono text-muted-foreground">
                              {new Date(mov.fecha).toLocaleDateString()} ·{' '}
                              {new Date(mov.fecha).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          {mov.comentario && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {mov.comentario}
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
              <Card className="border shadow-xs">
                <CardHeader className="py-3.5 px-5 border-b bg-muted/30 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-brand-red" />
                      Expediente de auditoría y trazabilidad SGC
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Resumen formal consolidado para auditores de calidad y órganos de control.
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.print()}
                    className="gap-1.5 text-xs"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Imprimir / Exportar
                  </Button>
                </CardHeader>
                <CardContent className="p-5 space-y-4 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Bloque 1: Origen */}
                    <div className="p-3.5 rounded-lg border bg-muted/20 space-y-2">
                      <h4 className="font-bold text-foreground flex items-center gap-1.5 text-xs text-brand-red">
                        <Building2 className="h-3.5 w-3.5" /> 1. Origen y Solicitante
                      </h4>
                      <div className="flex justify-between py-1 border-b">
                        <span className="text-muted-foreground">Unidad de Gestión:</span>
                        <span className="font-semibold text-foreground">{solicitud.unidadGestion?.nombre}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b">
                        <span className="text-muted-foreground">Área de Origen:</span>
                        <span className="font-semibold text-foreground">{solicitud.areaSolicitante?.nombre}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b">
                        <span className="text-muted-foreground">Proceso Sustantivo de Referencia:</span>
                        <span className="font-semibold text-foreground">
                          {solicitud.procesoOrigen?.nombre || 'Despacho Judicial / Gestión General'}
                        </span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-muted-foreground">Quién Solicitó:</span>
                        <span className="font-semibold text-foreground">
                          {solicitud.solicitante?.nombres} {solicitud.solicitante?.apellidoPaterno} (DNI: {solicitud.solicitante?.dni})
                        </span>
                      </div>
                    </div>

                    {/* Bloque 2: Destino */}
                    <div className="p-3.5 rounded-lg border bg-muted/20 space-y-2">
                      <h4 className="font-bold text-foreground flex items-center gap-1.5 text-xs text-brand-red">
                        <GitBranch className="h-3.5 w-3.5" /> 2. Destino y Atención
                      </h4>
                      <div className="flex justify-between py-1 border-b">
                        <span className="text-muted-foreground">Área Destino de Apoyo:</span>
                        <span className="font-semibold text-foreground">{solicitud.areaDestino?.nombre}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b">
                        <span className="text-muted-foreground">Jefe Receptor:</span>
                        <span className="font-semibold text-foreground">
                          {solicitud.areaDestino?.responsable
                            ? `${solicitud.areaDestino.responsable.nombres} ${solicitud.areaDestino.responsable.apellidoPaterno}`
                            : 'No asignado'}
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b">
                        <span className="text-muted-foreground">Ingeniero / Responsable Derivado:</span>
                        <span className="font-semibold text-blue-700">
                          {ingenieroAsignado
                            ? `${ingenieroAsignado.nombres} ${ingenieroAsignado.apellidoPaterno}`
                            : 'Pendiente de derivación'}
                        </span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-muted-foreground">Procedimiento Normado:</span>
                        <span className="font-semibold text-foreground">{solicitud.procedimientoDestino?.nombre ?? 'Por definir al derivar'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Bloque 3: Fechas y Cronología */}
                  <div className="p-3.5 rounded-lg border bg-muted/20 space-y-2">
                    <h4 className="font-bold text-foreground flex items-center gap-1.5 text-xs text-brand-red">
                      <Clock className="h-3.5 w-3.5" /> 3. Fechas Clave y Trazabilidad Temporal
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-2.5 rounded bg-background border">
                        <span className="text-muted-foreground text-[11px] block">Fecha y Hora de Radicación</span>
                        <span className="font-semibold text-foreground">
                          {new Date(solicitud.fechaSolicitud).toLocaleString()}
                        </span>
                      </div>
                      <div className="p-2.5 rounded bg-background border">
                        <span className="text-muted-foreground text-[11px] block">Fecha y Hora de Derivación</span>
                        <span className="font-semibold text-foreground">
                          {(() => {
                            const movDeriv = solicitud.movimientos?.find(m => m.tipoMovimiento === 'DERIVACION');
                            return movDeriv ? new Date(movDeriv.fecha).toLocaleString() : 'Aún no derivada';
                          })()}
                        </span>
                      </div>
                      <div className="p-2.5 rounded bg-background border">
                        <span className="text-muted-foreground text-[11px] block">Fecha y Hora de Cierre</span>
                        <span className="font-semibold text-emerald-700">
                          {solicitud.fechaCierre ? new Date(solicitud.fechaCierre).toLocaleString() : 'En curso'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bloque 4: Conformidad y Cierre */}
                  <div className="p-3.5 rounded-lg border bg-muted/20 space-y-2">
                    <h4 className="font-bold text-foreground flex items-center gap-1.5 text-xs text-brand-red">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 4. Conformidad y Evidencias
                    </h4>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Estado Actual:</span>
                      <span>{getEstadoBadge(solicitud.estado)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Conformidad del Usuario:</span>
                      <span className="font-semibold text-foreground">
                        {solicitud.estado === 'CERRADA' || solicitud.estado === 'CONFORME'
                          ? `Otorgada por ${solicitud.solicitante?.nombres} ${solicitud.solicitante?.apellidoPaterno}`
                          : 'Pendiente de confirmación del solicitante'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-muted-foreground">Evidencias Adjuntas al Expediente:</span>
                      <span className="font-semibold text-foreground">
                        {solicitud.adjuntos?.length || 0} archivo(s) registrado(s)
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* MODAL 1: Derivar Solicitud */}
        <Dialog open={modalDerivarOpen} onOpenChange={setModalDerivarOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Derivar Solicitud a Ingeniero / Servidor</DialogTitle>
              <DialogDescription>
                Selecciona un miembro autorizado del área destino y registra las instrucciones para la atención.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                <p className="font-semibold text-muted-foreground">Procedimiento a aplicar</p>
                <p className="mt-0.5 text-sm font-semibold text-foreground">
                  {solicitud?.procedimientoDestino ? `${solicitud.procedimientoDestino.codigo} · ${solicitud.procedimientoDestino.nombre}` : 'Sin procedimiento: devuélvela al jefe solicitante'}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">Lo eligió el jefe del área solicitante. Si no corresponde, usa «Devolver al jefe solicitante» en el detalle.</p>
              </div>

              <Field>
                <FieldLabel>Ingeniero / Servidor Asignado *</FieldLabel>
                <Select
                  value={valorIngeniero}
                  onValueChange={(value) => setSelectedIngenieroId(value || '')}
                  disabled={cargandoCandidatos || errorCandidatos}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecciona un ingeniero">
                      {candidatoSeleccionado
                        ? `${candidatoSeleccionado.nombres} ${candidatoSeleccionado.apellidoPaterno}`
                        : undefined}
                    </SelectValue>
                  </SelectTrigger>

                  <SelectContent>
                    {candidatos.map((candidato) => (
                      <SelectItem
                        key={candidato.id}
                        value={String(candidato.id)}
                      >
                        {candidato.nombres} {candidato.apellidoPaterno}{' '}
                        ({candidato.username}){candidato.sugerido ? ' · responsable del procedimiento' : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {candidatoSugerido && candidatoSeleccionado?.id === candidatoSugerido.id && (
                  <p className="mt-1 text-xs text-emerald-700">Autocompletado: es el personal responsable de este procedimiento. Puedes cambiarlo.</p>
                )}
                {cargandoCandidatos ? (
                  <p className="text-sm text-muted-foreground mt-1">
                    Consultando candidatos…
                  </p>
                ) : errorCandidatos ? (
                  <div className="space-y-2 text-sm mt-1">
                    <p>No se pudieron consultar los candidatos.</p>
                    <button
                      type="button"
                      className="underline"
                      onClick={() => void recargarCandidatos()}
                    >
                      Reintentar
                    </button>
                  </div>
                ) : candidatos.length === 0 ? (
                  <p className="text-sm text-muted-foreground mt-1">
                    No hay miembros activos del área destino con los permisos
                    necesarios para atender esta solicitud.
                  </p>
                ) : null}
              </Field>

              <Field>
                <FieldLabel>Instrucciones de Derivación (Opcional)</FieldLabel>
                <Textarea
                  placeholder="Instrucciones para el ingeniero..."
                  value={derivarComentario}
                  onChange={(e) => setDerivarComentario(e.target.value)}
                  rows={3}
                />
              </Field>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setModalDerivarOpen(false)} disabled={isDerivando}>
                Cancelar
              </Button>
              <Button
                onClick={handleDerivar}
                disabled={
                  isDerivando ||
                  cargandoCandidatos ||
                  errorCandidatos ||
                  !candidatoSeleccionado
                }
                className="bg-amber-600 hover:bg-amber-700 text-white"
              >
                {isDerivando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirmar derivación
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL 2: Finalizar atención (Atención + Documentos y evidencias) */}
        <Dialog open={modalCompletarOpen} onOpenChange={(o) => { if (!finalizando) setModalCompletarOpen(o); }}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Finalizar atención</DialogTitle>
              <DialogDescription>
                Registra lo que hiciste. Al guardar se completan la atención y los documentos y evidencias, y la solicitud pasa a la conformidad del solicitante.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              {anexosSinFirmaIngeniero.length > 0 && (
                <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Antes debes firmar {anexosSinFirmaIngeniero.length === 1 ? 'un anexo' : `${anexosSinFirmaIngeniero.length} anexos`}: usa «Firmar todos» en Formatos del procedimiento.
                </p>
              )}
              <Field>
                <FieldLabel>Informe de lo realizado</FieldLabel>
                <Textarea
                  placeholder="Diagnóstico, labor técnica realizada y resultado…"
                  value={completarComentario}
                  onChange={(e) => setCompletarComentario(e.target.value)}
                  rows={4}
                />
              </Field>
              <Field>
                <FieldLabel>Evidencias (opcional)</FieldLabel>
                <Input
                  type="file"
                  multiple
                  onChange={(e) => setArchivosFinalizar(Array.from(e.target.files ?? []))}
                  className="text-xs"
                />
                {archivosFinalizar.length > 0 ? (
                  <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                    {archivosFinalizar.map((f) => <li key={f.name}>• {f.name} ({(f.size / 1024 / 1024).toFixed(1)} MB)</li>)}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">Puedes finalizar sin adjuntar nada. Máximo 10 MB por archivo.</p>
                )}
              </Field>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setModalCompletarOpen(false)} disabled={finalizando}>
                Cancelar
              </Button>
              <Button onClick={handleCompletarEtapa} disabled={finalizando || isCompletando || anexosSinFirmaIngeniero.length > 0} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                {finalizando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Finalizar atención
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL 3: Dar Conformidad */}
        <Dialog open={modalConformidadOpen} onOpenChange={setModalConformidadOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Otorga tu Conformidad</DialogTitle>
              <DialogDescription>
                Confirma que la atención recibida es conforme. Esta acción
                registrará tu conformidad y cerrará la solicitud.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <Field>
                <FieldLabel>Comentarios de Conformidad (Opcional)</FieldLabel>
                <Textarea
                  placeholder="ej. Se verificó el funcionamiento correcto del equipo y se recibió el bien a entera satisfacción..."
                  value={conformidadComentario}
                  onChange={(e) => setConformidadComentario(e.target.value)}
                  rows={3}
                />
              </Field>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setModalConformidadOpen(false)} disabled={isConformando}>
                Cancelar
              </Button>
              <Button
                onClick={handleDarConformidad}
                disabled={
                  isConformando ||
                  !puedeDarConformidad ||
                  !revisionSigueVigente()
                }
                className="bg-emerald-700 hover:bg-emerald-800 text-white"
              >
                {isConformando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Dar conformidad y cerrar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL 4: Observar Solicitud */}
        <Dialog open={modalObservarOpen} onOpenChange={setModalObservarOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Observar solicitud</DialogTitle>
              <DialogDescription>
                Indica qué puntos faltan o no quedaron conformes para que el ingeniero subsane.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <Field>
                <FieldLabel>Motivo de la Observación *</FieldLabel>
                <Textarea
                  placeholder="Describe qué aspecto requiere corrección o atención adicional..."
                  value={observacionMotivo}
                  onChange={(e) => setObservacionMotivo(e.target.value)}
                  rows={4}
                  required
                />
              </Field>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setModalObservarOpen(false)} disabled={isObservando}>
                Cancelar
              </Button>
              <Button
                onClick={handleObservar}
                disabled={
                  isObservando ||
                  !puedeObservar ||
                  !revisionSigueVigente() ||
                  !observacionMotivo.trim()
                }
                variant="destructive"
              >
                {isObservando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enviar observación
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL 5: Subir Evidencia Adicional */}
        <Dialog open={modalAdjuntoOpen} onOpenChange={setModalAdjuntoOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Adjuntar evidencia adicional</DialogTitle>
              <DialogDescription>
                El archivo quedará asociado a la etapa y al ciclo de atención que estaban activos al abrir este formulario.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <Field>
                <FieldLabel htmlFor="archivo-evidencia">
                  Archivo de evidencia *
                </FieldLabel>
                <Input
                  id="archivo-evidencia"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx"
                  disabled={isSubiendoAdjunto}
                  onChange={(event) =>
                    setArchivoEvidencia(event.target.files?.[0] ?? null)
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Tamaño máximo: 10 MB.
                </p>
              </Field>

              <Field>
                <FieldLabel>Descripción (Opcional)</FieldLabel>
                <Input
                  placeholder="Breve nota explicativa..."
                  value={adjuntoDesc}
                  onChange={(e) => setAdjuntoDesc(e.target.value)}
                />
              </Field>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setModalAdjuntoOpen(false)} disabled={isSubiendoAdjunto}>
                Cancelar
              </Button>
              <Button
                onClick={handleSubirAdjunto}
                disabled={
                  isSubiendoAdjunto ||
                  !archivoEvidencia ||
                  !puedeAdjuntarEvidencia
                }
                className=""
              >
                {isSubiendoAdjunto && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar evidencia
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL 6: Firmar Atención Técnica */}
        <Dialog open={modalFirmarAtencionOpen} onOpenChange={setModalFirmarAtencionOpen}>
          <DialogContent className="max-w-md sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-blue-700" />
                Firmar atención y solución técnica
              </DialogTitle>
              <DialogDescription className="text-xs">
                Estamparás tu firma digital institucional como ingeniero resolutor, registrando fecha, hora y código de auditoría SGC.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2 text-xs">
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 space-y-1">
                <p className="font-bold text-blue-950 dark:text-blue-200">
                  Firmante: {currentUser?.nombres} {currentUser?.apellidoPaterno} {currentUser?.apellidoMaterno}
                </p>
                <p className="text-blue-800 dark:text-blue-300">
                  DNI: <span className="font-mono">{currentUser?.dni || 'N/A'}</span> • Rol: {currentUser?.rol?.nombre || 'Ingeniero'}
                </p>
              </div>

              <Field>
                <FieldLabel>Motivo de la Firma</FieldLabel>
                <Input
                  value={motivoFirmaAtencion}
                  onChange={(e) => setMotivoFirmaAtencion(e.target.value)}
                  placeholder="Atención y Solución Técnica del Requerimiento"
                />
              </Field>

              <Field>
                <FieldLabel>Cargo en el Documento (Opcional)</FieldLabel>
                <Input
                  value={cargoFirmanteAtencion}
                  onChange={(e) => setCargoFirmanteAtencion(e.target.value)}
                  placeholder={`${currentUser?.rol?.nombre || 'Especialista'} - ${solicitud?.areaDestino?.nombre || 'Área Técnica'}`}
                />
              </Field>
            </div>

            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setModalFirmarAtencionOpen(false)} disabled={isFirmandoAtencion}>
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={handleFirmarAtencion}
                disabled={isFirmandoAtencion}
                className="bg-blue-700 hover:bg-blue-800 text-white font-bold gap-1.5"
              >
                {isFirmandoAtencion ? <Loader2 className="h-4 w-4 animate-spin" /> : <PenTool className="h-4 w-4" />}
                Confirmar y estampar firma
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal de Impresión y Exportación Oficial en PDF con Firmas ONPE / PJ */}
        <SolicitudPdfModal
          solicitud={solicitud}
          open={pdfModalOpen}
          onOpenChange={setPdfModalOpen}
        />
      </SidebarInset>
    </SidebarProvider>
  );
}

function solicitanteUsername(user: any): string {
  if (!user) return '';
  return user.username || (user.correoInstitucional ? user.correoInstitucional.split('@')[0] : '');
}

