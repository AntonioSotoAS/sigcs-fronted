import { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  Scale,
  Search,
  Loader2,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Download,
  RefreshCw,
  Calendar,
  Building2,
  FolderKanban,
  CheckCircle,
  Filter,
  Eye,
  ArrowRight,
  Database,
  ExternalLink,
} from 'lucide-react';
import {
  useGetExpedientesSijQuery,
  type ExpedienteSij,
} from '@/modules/expedientes-sij/api/expedientesSijApi';
import toast from 'react-hot-toast';

interface ExpedientesSijTableProps {
  className?: string;
  defaultLimit?: number;
}

export function ExpedientesSijTable({
  className = '',
  defaultLimit = 50,
}: ExpedientesSijTableProps) {
  // Filters
  const [fechaInicio, setFechaInicio] = useState<string>('2025-01-01');
  const [fechaFin, setFechaFin] = useState<string>('2025-12-31');
  const [search, setSearch] = useState<string>('');
  const [tipoFilter, setTipoFilter] = useState<string>('TODOS');
  const [procesoFilter, setProcesoFilter] = useState<string>('754');
  const [limit, setLimit] = useState<number>(defaultLimit);
  const [selectedExpediente, setSelectedExpediente] = useState<ExpedienteSij | null>(null);

  // Query ODBC
  const {
    data: response,
    isLoading,
    isFetching,
    refetch,
  } = useGetExpedientesSijQuery(
    {
      fechaInicio,
      fechaFin,
      limit,
      search: search || undefined,
      tipo: tipoFilter !== 'TODOS' ? tipoFilter : undefined,
      c_proceso: procesoFilter,
    },
    {
      refetchOnMountOrArgChange: true,
    }
  );

  const expedientes = response?.data || [];
  const kpis = response?.kpis || {
    totalExpedientes: 0,
    totalElectronicos: 0,
    totalFisicos: 0,
    promedioCalificaDias: 0,
    promedioDuracionSalaDias: 0,
    conSentencia: 0,
    pendientesSentencia: 0,
  };

  // Quick date presets
  const handleSetYear = (year: '2025' | '2026') => {
    setFechaInicio(`${year}-01-01`);
    setFechaFin(`${year}-12-31`);
  };

  // Helper date formatter
  const formatDateDisplay = (dateStr: string | null) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr);
      return d.toLocaleDateString('es-PE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return String(dateStr);
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (expedientes.length === 0) {
      toast.error('No hay datos para exportar.');
      return;
    }

    const headers = [
      'Nro Unico',
      'Juzgado Origen',
      'Juzgado Actual',
      'Tipo',
      'Nro Expediente',
      'Proceso',
      'Fecha Ingreso',
      'Fecha Califica',
      'Dias Califica',
      'Nro Bit Sentencia',
      'Fecha Sentencia',
      'Acto Procesal',
      'Fecha Concesorio',
      'Fecha Retorno',
      'Duracion Sentencia (Dias)',
      'Duracion Sala (Dias)',
    ];

    const rows = expedientes.map((e) => [
      `"${e.n_unico}"`,
      `"${e.juz_origen}"`,
      `"${e.juz_actual}"`,
      `"${e.tipo}"`,
      `"${e.nro_exp}"`,
      `"${e.x_desc_proceso}"`,
      `"${e.f_ingreso || ''}"`,
      `"${e.f_califica || ''}"`,
      e.t_califica ?? '',
      e.n_bit_sentecia ?? '',
      `"${e.f_sentecia || ''}"`,
      `"${e.acto_procesal || ''}"`,
      `"${e.f_concesorio || ''}"`,
      `"${e.f_retorno || ''}"`,
      e.t_dur_sentencia ?? '',
      e.t_dur_sala ?? '',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Expedientes_Segunda_Sala_Civil_${fechaInicio}_${fechaFin}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Archivo CSV exportado exitosamente.');
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header institucional con indicador ODBC */}
      <Card className="border shadow-xs bg-linear-to-r from-slate-900 via-slate-800 to-indigo-950 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 h-40 w-40 rounded-full bg-blue-500/10 blur-xl pointer-events-none" />
        <CardContent className="p-5 md:p-6 relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-xs font-semibold gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Conexión ODBC Sybase SQL Anywhere (SIJ) en Línea
              </Badge>
              <Badge variant="outline" className="text-slate-300 border-slate-600 text-xs">
                Instancias 601 y 602
              </Badge>
            </div>
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <Scale className="h-6 w-6 text-amber-400" />
              Flujo Principal Jurisdiccional • Segunda Sala Civil
            </h2>
            <p className="text-xs md:text-sm text-slate-300">
              Control de tiempos procesales, calificación, duración en sala y sentencias de vista para el alcance ISO 9001.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs gap-1.5 font-medium"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              <span>{isFetching ? 'Consultando ODBC...' : 'Actualizar SIJ'}</span>
            </Button>
            <Button
              size="sm"
              onClick={handleExportCSV}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs gap-1.5 shadow-sm"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar Excel / CSV</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPIs Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border shadow-2xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Total Expedientes</span>
              <FolderKanban className="h-4 w-4 text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {kpis.totalExpedientes}
            </p>
            <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
              <span className="text-blue-700 font-semibold">{kpis.totalElectronicos} EJE</span>
              <span>•</span>
              <span className="text-slate-600 font-medium">{kpis.totalFisicos} Físicos</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border shadow-2xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Prom. Calificación</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {kpis.promedioCalificaDias} <span className="text-sm font-normal text-muted-foreground">días</span>
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Tiempo medio de calificación inicial
            </p>
          </CardContent>
        </Card>

        <Card className="border shadow-2xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Prom. Duración Sala</span>
              <Building2 className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {kpis.promedioDuracionSalaDias} <span className="text-sm font-normal text-muted-foreground">días</span>
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Trámite total hasta sentencia/retorno
            </p>
          </CardContent>
        </Card>

        <Card className="border shadow-2xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-medium">Sentencias Emitidas</span>
              <CheckCircle className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {kpis.conSentencia}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              {kpis.pendientesSentencia} causas en trámite
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <Card className="border shadow-2xs">
        <CardContent className="p-3.5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Buscador */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por N° expediente (ej. 00001-2025), N° único, materia o juzgado..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 text-xs"
              />
            </div>

            {/* Presets Rápidos de Años y Tipo */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center border rounded-lg p-0.5 bg-muted/30">
                <Button
                  type="button"
                  variant={fechaInicio.startsWith('2025') ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => handleSetYear('2025')}
                  className="h-7 text-xs px-2.5 font-medium"
                >
                  Año 2025
                </Button>
                <Button
                  type="button"
                  variant={fechaInicio.startsWith('2026') ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => handleSetYear('2026')}
                  className="h-7 text-xs px-2.5 font-medium"
                >
                  Año 2026
                </Button>
              </div>

              {/* Selector Proceso Maestro */}
              <div className="w-52">
                <Select value={procesoFilter} onValueChange={(v) => setProcesoFilter(v || '754')}>
                  <SelectTrigger className="h-8 text-xs font-medium">
                    <SelectValue placeholder="Proceso..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="754">Ley 30364 - Violencia (754)</SelectItem>
                    <SelectItem value="all">Todos los Procesos</SelectItem>
                    <SelectItem value="009">Constitucional (009)</SelectItem>
                    <SelectItem value="022">Conocimiento (022)</SelectItem>
                    <SelectItem value="069">Especial (069)</SelectItem>
                    <SelectItem value="007">Amparo (007)</SelectItem>
                    <SelectItem value="062">Sumarísimo (062)</SelectItem>
                    <SelectItem value="025">Cumplimiento (025)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Selector Tipo */}
              <div className="w-36">
                <Select value={tipoFilter} onValueChange={(v) => setTipoFilter(v || 'TODOS')}>
                  <SelectTrigger className="h-8 text-xs font-medium">
                    <SelectValue placeholder="Tipo..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODOS">Todos los Tipos</SelectItem>
                    <SelectItem value="ELECTRONICO">Electrónico (EJE)</SelectItem>
                    <SelectItem value="FISICO">Físico</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Selector Límite */}
              <div className="w-28">
                <Select value={String(limit)} onValueChange={(v) => setLimit(Number(v))}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Filas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="25">25 filas</SelectItem>
                    <SelectItem value="50">50 filas</SelectItem>
                    <SelectItem value="100">100 filas</SelectItem>
                    <SelectItem value="200">200 filas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Rango de fechas manual */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t text-xs text-muted-foreground">
            <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-blue-600" />
              Rango F. Ingreso:
            </span>
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="h-7 text-xs w-36"
              />
              <span>hasta</span>
              <Input
                type="date"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                className="h-7 text-xs w-36"
              />
            </div>
            <span className="ml-auto text-[11px] text-muted-foreground">
              Mostrando {expedientes.length} registros cargados vía ODBC
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de Expedientes */}
      <Card className="border shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50 dark:bg-slate-900 border-b">
              <TableRow className="text-xs">
                <TableHead className="font-bold text-slate-900 dark:text-slate-100 min-w-[160px]">
                  N° Expediente
                </TableHead>
                <TableHead className="font-bold min-w-[100px]">Tipo</TableHead>
                <TableHead className="font-bold min-w-[130px]">Materia / Proceso</TableHead>
                <TableHead className="font-bold min-w-[160px]">Juzgado Origen</TableHead>
                <TableHead className="font-bold min-w-[180px]">Juzgado Actual</TableHead>
                <TableHead className="font-bold min-w-[100px]">F. Ingreso</TableHead>
                <TableHead className="font-bold min-w-[100px]">F. Califica</TableHead>
                <TableHead className="font-bold text-center min-w-[90px]">T. Califica</TableHead>
                <TableHead className="font-bold min-w-[140px]">Acto Procesal</TableHead>
                <TableHead className="font-bold min-w-[100px]">F. Sentencia</TableHead>
                <TableHead className="font-bold text-center min-w-[100px]">Duración Sala</TableHead>
                <TableHead className="font-bold text-right min-w-[70px]">Acción</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={12} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                      <p className="text-xs font-medium text-muted-foreground">
                        Conectando a base de datos judicial ODBC (SIJ)...
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : expedientes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={12} className="py-10 text-center text-xs text-muted-foreground">
                    <Scale className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                    No se encontraron expedientes en el rango de fechas seleccionado.
                  </TableCell>
                </TableRow>
              ) : (
                expedientes.map((exp, idx) => {
                  const duracionDias = exp.t_dur_sala ?? 0;
                  const duracionBadgeColor =
                    duracionDias <= 60
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : duracionDias <= 120
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-red-50 text-red-700 border-red-200';

                  return (
                    <TableRow key={`${exp.n_unico}-${idx}`} className="text-xs hover:bg-muted/40 transition-colors">
                      <TableCell className="font-bold text-blue-900 dark:text-blue-300">
                        <div className="flex flex-col">
                          <span className="font-mono">{exp.nro_exp}</span>
                          <span className="text-[10px] text-muted-foreground font-normal">
                            Único: {exp.n_unico}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold ${exp.tipo === 'ELECTRONICO'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-slate-100 text-slate-700 border-slate-300'
                            }`}
                        >
                          {exp.tipo}
                        </Badge>
                      </TableCell>

                      <TableCell className="font-medium text-slate-800 dark:text-slate-200">
                        {exp.x_desc_proceso || '-'}
                      </TableCell>

                      <TableCell className="text-muted-foreground">
                        {exp.juz_origen || '-'}
                      </TableCell>

                      <TableCell className="text-slate-800 dark:text-slate-200 font-medium">
                        {exp.juz_actual || '-'}
                      </TableCell>

                      <TableCell className="text-muted-foreground">
                        {formatDateDisplay(exp.f_ingreso)}
                      </TableCell>

                      <TableCell className="text-muted-foreground">
                        {formatDateDisplay(exp.f_califica)}
                      </TableCell>

                      <TableCell className="text-center font-bold">
                        {exp.t_califica !== null ? (
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[11px]">
                            {exp.t_califica} d
                          </span>
                        ) : (
                          '-'
                        )}
                      </TableCell>

                      <TableCell>
                        {exp.acto_procesal ? (
                          <Badge variant="outline" className="text-[10px] bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold">
                            {exp.acto_procesal}
                          </Badge>
                        ) : (
                          <span className="text-[11px] text-amber-700 font-medium">
                            En trámite
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="text-muted-foreground">
                        {formatDateDisplay(exp.f_sentecia)}
                      </TableCell>

                      <TableCell className="text-center">
                        <Badge variant="outline" className={`text-[11px] font-bold ${duracionBadgeColor}`}>
                          {duracionDias} d
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedExpediente(exp)}
                          className="h-7 w-7 p-0 hover:bg-blue-50 text-blue-600"
                          title="Ver detalle de hitos y plazos"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Modal de Detalle de Expediente Judicial */}
      <Dialog open={!!selectedExpediente} onOpenChange={(open) => !open && setSelectedExpediente(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader className="border-b pb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-red-100 text-red-700">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-slate-900">
                  Expediente Judicial: {selectedExpediente?.nro_exp}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Seguimiento de tiempos e hitos procesales en la Segunda Sala Civil
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {selectedExpediente && (
            <div className="space-y-4 py-2 text-xs">
              {/* Resumen Principal */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border">
                <div>
                  <span className="text-muted-foreground block text-[11px]">N° Único:</span>
                  <span className="font-mono font-bold">{selectedExpediente.n_unico}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[11px]">Tipo de Expediente:</span>
                  <Badge variant="outline" className="text-[10px] font-bold mt-0.5">
                    {selectedExpediente.tipo}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[11px]">Proceso / Materia:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {selectedExpediente.x_desc_proceso}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-muted-foreground block text-[11px]">Juzgado Origen:</span>
                  <span className="font-medium">{selectedExpediente.juz_origen}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[11px]">Juzgado Actual:</span>
                  <span className="font-medium">{selectedExpediente.juz_actual}</span>
                </div>
              </div>

              {/* Hitos Procesales y Tiempos */}
              <div className="border rounded-lg p-3 space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-amber-600" />
                  Cronología de Tiempos Judiciales (SIJ)
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-2.5 rounded-md bg-muted/40 border">
                    <span className="text-muted-foreground text-[10px] block">1. Fecha Ingreso</span>
                    <span className="font-semibold">{formatDateDisplay(selectedExpediente.f_ingreso)}</span>
                  </div>

                  <div className="p-2.5 rounded-md bg-muted/40 border">
                    <span className="text-muted-foreground text-[10px] block">2. Fecha Califica</span>
                    <span className="font-semibold">{formatDateDisplay(selectedExpediente.f_califica)}</span>
                    <span className="text-[10px] text-blue-700 block font-bold">
                      T. Califica: {selectedExpediente.t_califica ?? 0} días
                    </span>
                  </div>

                  <div className="p-2.5 rounded-md bg-muted/40 border">
                    <span className="text-muted-foreground text-[10px] block">3. Sentencia</span>
                    <span className="font-semibold">{formatDateDisplay(selectedExpediente.f_sentecia)}</span>
                    <span className="text-[10px] text-indigo-700 block font-bold">
                      {selectedExpediente.acto_procesal || 'Pendiente'}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-md bg-muted/40 border">
                    <span className="text-muted-foreground text-[10px] block">4. Fecha Retorno</span>
                    <span className="font-semibold">{formatDateDisplay(selectedExpediente.f_retorno)}</span>
                    <span className="text-[10px] text-emerald-700 block font-bold">
                      Duración Sala: {selectedExpediente.t_dur_sala ?? 0} días
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-md bg-blue-50/70 border border-blue-200 dark:bg-blue-950/30">
                  <span className="font-medium text-blue-900 dark:text-blue-200">
                    Duración Total en Sala Civil:
                  </span>
                  <Badge className="bg-blue-600 text-white font-bold">
                    {selectedExpediente.t_dur_sala ?? 0} días calendario
                  </Badge>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
