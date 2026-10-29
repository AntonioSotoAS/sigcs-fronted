import { useState } from 'react';
import {
  Card,
  CardContent,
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
  FileText,
  Download,
  RefreshCw,
  Calendar,
  Building2,
  FolderKanban,
  CheckCircle,
  Eye,
  X,
  Layers,
  ArrowUpDown,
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
      'F. Ingreso',
      'F. Califica',
      'T. Califica (dias)',
      'Nro Bit Sentencia',
      'F. Sentencia',
      'Acto Procesal',
      'F. Concesorio',
      'F. Retorno',
      'T. Duracion Sentencia (dias)',
      'T. Duracion Sala (dias)',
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
    <div className={`w-full max-w-full min-w-0 space-y-4 overflow-hidden ${className}`}>
      {/* 1. Header Banner Institucional con Conexión ODBC */}
      <Card className="border shadow-xs bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 h-36 w-36 rounded-full bg-blue-500/10 blur-xl pointer-events-none" />
        <CardContent className="p-4 md:p-5 relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[11px] font-semibold gap-1.5 py-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Conexión ODBC Sybase SQL Anywhere (SIJ) Activa
              </Badge>
              <Badge variant="outline" className="text-slate-300 border-slate-600 text-[11px] py-0.5">
                Instancia 602 • 2° Sala Civil
              </Badge>
            </div>
            <h2 className="text-lg md:text-xl font-extrabold tracking-tight text-white flex items-center gap-2">
              <Scale className="h-5 w-5 text-amber-400 shrink-0" />
              <span>Flujo Jurisdiccional • Segunda Sala Civil</span>
            </h2>
            <p className="text-xs text-slate-300">
              Tiempos de calificación, duración en sala y sentencias de vista bajo alcance ISO 9001:2015.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs gap-1.5 font-medium h-8"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              <span>{isFetching ? 'Consultando...' : 'Actualizar'}</span>
            </Button>
            <Button
              size="sm"
              onClick={handleExportCSV}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs gap-1.5 shadow-sm h-8"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar Excel</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 2. Tarjetas KPI Compactas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 w-full">
        <Card className="border shadow-2xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Expedientes</span>
              <FolderKanban className="h-4 w-4 text-blue-600 shrink-0" />
            </div>
            <p className="text-2xl font-extrabold text-foreground">{kpis.totalExpedientes}</p>
            <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
              <span className="text-blue-700 font-bold">{kpis.totalElectronicos} EJE</span>
              <span>•</span>
              <span className="text-slate-600 font-medium">{kpis.totalFisicos} Físicos</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border shadow-2xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider">Prom. Calificación</span>
              <Clock className="h-4 w-4 text-amber-600 shrink-0" />
            </div>
            <p className="text-2xl font-extrabold text-foreground">
              {kpis.promedioCalificaDias} <span className="text-xs font-normal text-muted-foreground">días</span>
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Calificación inicial de admisibilidad
            </p>
          </CardContent>
        </Card>

        <Card className="border shadow-2xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider">Prom. Duración Sala</span>
              <Building2 className="h-4 w-4 text-indigo-600 shrink-0" />
            </div>
            <p className="text-2xl font-extrabold text-foreground">
              {kpis.promedioDuracionSalaDias} <span className="text-xs font-normal text-muted-foreground">días</span>
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Trámite hasta resolución / retorno
            </p>
          </CardContent>
        </Card>

        <Card className="border shadow-2xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider">Sentencias Emitidas</span>
              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            </div>
            <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
              {kpis.conSentencia}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1 font-medium">
              {kpis.pendientesSentencia} causas en trámite
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 3. Barra de Búsqueda y Filtros Optimizada */}
      <Card className="border shadow-2xs w-full">
        <CardContent className="p-3 space-y-2.5">
          {/* Fila 1: Buscador y selectores rápidos */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            {/* Buscador */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Buscar por N° expediente, N° único, materia o juzgado..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8.5 h-8 text-xs w-full"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Controles de filtro */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Presets Años */}
              <div className="flex items-center border rounded-lg p-0.5 bg-muted/30">
                <Button
                  type="button"
                  variant={fechaInicio.startsWith('2025') ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => handleSetYear('2025')}
                  className="h-6.5 text-[11px] px-2.5 font-bold"
                >
                  2025
                </Button>
                <Button
                  type="button"
                  variant={fechaInicio.startsWith('2026') ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => handleSetYear('2026')}
                  className="h-6.5 text-[11px] px-2.5 font-bold"
                >
                  2026
                </Button>
              </div>

              {/* Selector Proceso */}
              <div className="w-48">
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
              <div className="w-32">
                <Select value={tipoFilter} onValueChange={(v) => setTipoFilter(v || 'TODOS')}>
                  <SelectTrigger className="h-8 text-xs font-medium">
                    <SelectValue placeholder="Tipo..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODOS">Todos</SelectItem>
                    <SelectItem value="ELECTRONICO">Electrónico (EJE)</SelectItem>
                    <SelectItem value="FISICO">Físico</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Selector Límite */}
              <div className="w-24">
                <Select value={String(limit)} onValueChange={(v) => setLimit(Number(v))}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Límite" />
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

          {/* Fila 2: Rango manual de fechas y resumen */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5 text-[11px]">
                <Calendar className="h-3 w-3 text-blue-600" />
                F. Ingreso:
              </span>
              <Input
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="h-6.5 text-[11px] w-32"
              />
              <span className="text-[11px]">al</span>
              <Input
                type="date"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                className="h-6.5 text-[11px] w-32"
              />
            </div>

            <div className="text-[11px] font-medium text-muted-foreground">
              Mostrando <strong className="text-foreground">{expedientes.length}</strong> registros cargados vía ODBC
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4. Tabla de Expedientes Perfectamente Ajustada */}
      <Card className="w-full max-w-full min-w-0 border shadow-xs overflow-hidden rounded-xl bg-card">
        <div className="w-full overflow-x-auto">
          <Table className="w-full text-xs">
            <TableHeader className="bg-muted/50 border-b">
              <TableRow className="h-9 hover:bg-transparent">
                <TableHead className="font-extrabold text-foreground w-[175px] min-w-[165px]">
                  N° Expediente
                </TableHead>
                <TableHead className="font-extrabold text-foreground w-[85px] min-w-[80px] text-center">
                  Tipo
                </TableHead>
                <TableHead className="font-extrabold text-foreground w-[150px] min-w-[140px]">
                  Materia / Proceso
                </TableHead>
                <TableHead className="font-extrabold text-foreground w-[115px] min-w-[110px]">
                  Juzg. Origen
                </TableHead>
                <TableHead className="font-extrabold text-foreground w-[210px] min-w-[190px]">
                  Juzgado Actual
                </TableHead>
                <TableHead className="font-extrabold text-foreground w-[85px] min-w-[80px] text-center">
                  F. Ingreso
                </TableHead>
                <TableHead className="font-extrabold text-foreground w-[85px] min-w-[80px] text-center">
                  F. Califica
                </TableHead>
                <TableHead className="font-extrabold text-foreground w-[75px] min-w-[70px] text-center">
                  T. Calif.
                </TableHead>
                <TableHead className="font-extrabold text-foreground w-[115px] min-w-[105px]">
                  Acto Procesal
                </TableHead>
                <TableHead className="font-extrabold text-foreground w-[85px] min-w-[80px] text-center">
                  F. Sentencia
                </TableHead>
                <TableHead className="font-extrabold text-foreground w-[85px] min-w-[80px] text-center">
                  Duración
                </TableHead>
                <TableHead className="font-extrabold text-foreground w-[45px] text-center">
                  Ver
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={12} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                      <p className="text-xs font-semibold text-muted-foreground">
                        Consultando servidor judicial Sybase SQL Anywhere (SIJ)...
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : expedientes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={12} className="py-12 text-center text-xs text-muted-foreground">
                    <Scale className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                    No se encontraron expedientes en el rango de fechas seleccionado.
                  </TableCell>
                </TableRow>
              ) : (
                expedientes.map((exp, idx) => {
                  const duracionDias = exp.t_dur_sala ?? 0;
                  const duracionBadgeColor =
                    duracionDias <= 30
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : duracionDias <= 60
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-red-50 text-red-700 border-red-200';

                  const calificaDias = exp.t_califica;
                  const calificaBadgeColor =
                    calificaDias !== null && calificaDias <= 3
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : calificaDias !== null && calificaDias <= 10
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-red-50 text-red-700 border-red-200';

                  return (
                    <TableRow
                      key={`${exp.n_unico}-${idx}`}
                      className="hover:bg-muted/40 transition-colors border-b h-11"
                    >
                      {/* 1. N° Expediente */}
                      <TableCell className="py-2">
                        <div className="flex flex-col leading-tight">
                          <span className="font-mono font-bold text-blue-900 dark:text-blue-300 text-[11px] truncate" title={exp.nro_exp}>
                            {exp.nro_exp}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {exp.n_unico}
                          </span>
                        </div>
                      </TableCell>

                      {/* 2. Tipo */}
                      <TableCell className="py-2 text-center">
                        <span
                          className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                            exp.tipo === 'ELECTRONICO'
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {exp.tipo === 'ELECTRONICO' ? 'EJE' : 'FÍSICO'}
                        </span>
                      </TableCell>

                      {/* 3. Materia / Proceso */}
                      <TableCell className="py-2">
                        <div
                          className="font-medium text-foreground truncate max-w-[145px]"
                          title={exp.x_desc_proceso}
                        >
                          {exp.x_desc_proceso || '-'}
                        </div>
                      </TableCell>

                      {/* 4. Juzgado Origen */}
                      <TableCell className="py-2">
                        <div
                          className="text-muted-foreground truncate max-w-[110px]"
                          title={exp.juz_origen}
                        >
                          {exp.juz_origen || '-'}
                        </div>
                      </TableCell>

                      {/* 5. Juzgado Actual */}
                      <TableCell className="py-2">
                        <div
                          className="text-foreground font-medium truncate max-w-[200px]"
                          title={exp.juz_actual}
                        >
                          {exp.juz_actual || '-'}
                        </div>
                      </TableCell>

                      {/* 6. F. Ingreso */}
                      <TableCell className="py-2 text-center font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {formatDateDisplay(exp.f_ingreso)}
                      </TableCell>

                      {/* 7. F. Califica */}
                      <TableCell className="py-2 text-center font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {formatDateDisplay(exp.f_califica)}
                      </TableCell>

                      {/* 8. T. Califica */}
                      <TableCell className="py-2 text-center font-mono text-[11px]">
                        {exp.t_califica !== null ? (
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded-md font-bold text-[10px] border ${calificaBadgeColor}`}
                          >
                            {exp.t_califica} d
                          </span>
                        ) : (
                          '-'
                        )}
                      </TableCell>

                      {/* 9. Acto Procesal */}
                      <TableCell className="py-2">
                        {exp.acto_procesal ? (
                          <span
                            className="inline-block text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold px-2 py-0.5 rounded truncate max-w-[110px]"
                            title={exp.acto_procesal}
                          >
                            {exp.acto_procesal}
                          </span>
                        ) : null}
                      </TableCell>

                      {/* 10. F. Sentencia */}
                      <TableCell className="py-2 text-center font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {formatDateDisplay(exp.f_sentecia)}
                      </TableCell>

                      {/* 11. Duración Sala */}
                      <TableCell className="py-2 text-center font-mono">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md font-bold text-[10px] border ${duracionBadgeColor}`}
                        >
                          {duracionDias} d
                        </span>
                      </TableCell>

                      {/* 12. Acción */}
                      <TableCell className="py-2 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedExpediente(exp)}
                          className="h-7 w-7 p-0 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-full"
                          title="Ver detalle completo del expediente"
                        >
                          <Eye className="h-3.5 w-3.5" />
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
        <DialogContent className="max-w-xl">
          <DialogHeader className="border-b pb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-blue-100 text-blue-700">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  Expediente Judicial: {selectedExpediente?.nro_exp}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  N° Único: {selectedExpediente?.n_unico} • {selectedExpediente?.tipo}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {selectedExpediente && (
            <div className="space-y-4 pt-2 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 bg-muted/30 rounded-lg border">
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">Materia / Proceso</span>
                  <span className="font-semibold text-foreground text-sm">{selectedExpediente.x_desc_proceso}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">Acto Procesal</span>
                  <span className="font-semibold text-foreground text-sm">
                    {selectedExpediente.acto_procesal || '-'}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">Juzgado de Origen</span>
                  <span className="font-medium text-foreground">{selectedExpediente.juz_origen}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">Juzgado Actual</span>
                  <span className="font-medium text-foreground">{selectedExpediente.juz_actual}</span>
                </div>
              </div>

              {/* Tiempos e Hitos */}
              <div className="space-y-2">
                <h4 className="font-bold text-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-blue-600" />
                  Hitos Temporales e Indicadores de Duración
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center">
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded border">
                    <span className="text-[10px] text-muted-foreground block font-bold">F. Ingreso Sala</span>
                    <span className="font-mono font-semibold">{formatDateDisplay(selectedExpediente.f_ingreso)}</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded border">
                    <span className="text-[10px] text-muted-foreground block font-bold">F. Calificación</span>
                    <span className="font-mono font-semibold">{formatDateDisplay(selectedExpediente.f_califica)}</span>
                    <span className="text-[10px] block text-blue-600 font-bold mt-0.5">
                      {selectedExpediente.t_califica !== null ? `${selectedExpediente.t_califica} días` : '-'}
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded border">
                    <span className="text-[10px] text-muted-foreground block font-bold">F. Sentencia</span>
                    <span className="font-mono font-semibold">{formatDateDisplay(selectedExpediente.f_sentecia)}</span>
                    <span className="text-[10px] block text-indigo-600 font-bold mt-0.5">
                      {selectedExpediente.t_dur_sentencia ? `${selectedExpediente.t_dur_sentencia} días` : '-'}
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded border">
                    <span className="text-[10px] text-muted-foreground block font-bold">Duración Total Sala</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold text-sm block">
                      {selectedExpediente.t_dur_sala ?? 0} días
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      Retorno: {formatDateDisplay(selectedExpediente.f_retorno)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
export default ExpedientesSijTable;
