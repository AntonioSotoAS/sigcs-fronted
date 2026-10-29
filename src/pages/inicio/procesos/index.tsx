import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from '@/components/ui/sidebar';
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
import { ProcesosTable } from '@/components/procesos-table';
import { BookshelfSection } from '@/components/procedimientos/BookshelfSection';
import { ProcedureCoverView } from '@/components/procedimientos/ProcedureCoverView';
import { ProcedureOpenBookView } from '@/components/procedimientos/ProcedureOpenBookView';
import { useGetProcesosQuery } from '@/modules/proceso/api/procesoApi';
import { useGetAreasQuery } from '@/modules/area/api/areaApi';
import type { Procedimiento } from '@/modules/procedimiento/types';
import {
  PlusIcon,
  Search,
  Library,
  Table as TableIcon,
  X,
  BookOpen,
  FolderOpen,
  Loader2,
} from 'lucide-react';

export function ProcesosPage() {
  const navigate = useNavigate();

  // Paso del Flujo: 1. 'biblioteca' | 2. 'portada' | 3. 'abierto'
  const [flowStep, setFlowStep] = useState<'biblioteca' | 'portada' | 'abierto'>('biblioteca');

  // Vista alternativa dentro de biblioteca: 'estantes' o 'tabla'
  const [viewMode, setViewMode] = useState<'estantes' | 'tabla'>('estantes');

  // Filtros
  const [search, setSearch] = useState('');
  const [selectedArea, setSelectedArea] = useState('ALL');

  // Procedimiento seleccionado para portada o libro abierto
  const [selectedProceso, setSelectedProceso] = useState<Procedimiento | null>(null);

  // Consulta de procedimientos 100% REALES de la Base de Datos
  const { data: dbData, isLoading: isLoadingProcesos, refetch } = useGetProcesosQuery();
  const dbProcesos: Procedimiento[] = useMemo(() => {
    if (!dbData) return [];
    return Array.isArray(dbData) ? dbData : (dbData.items || []);
  }, [dbData]);

  // Consulta de áreas para el filtro dinámico
  const { data: areasData = [] } = useGetAreasQuery();

  // Mapear procedimientos reales con estado visual
  const allProcedures = useMemo(() => {
    return dbProcesos.map((p) => {
      const areaName = (p.area?.nombre || 'INFORMÁTICA').toUpperCase();
      return {
        ...p,
        areaNombreCustom: areaName,
        estadoVisual: p.activo ? (p.esPrincipal ? 'VIGENTE' : 'ACTIVO') : 'BORRADOR',
      };
    });
  }, [dbProcesos]);

  // Filtrado por buscador y por área
  const filteredProcedures = useMemo(() => {
    return allProcedures.filter((p) => {
      const areaName = (p.areaNombreCustom || p.area?.nombre || '').toUpperCase();
      const codeMatch = p.codigo.toLowerCase().includes(search.toLowerCase());
      const nameMatch = p.nombre.toLowerCase().includes(search.toLowerCase());
      const matchesSearch = !search.trim() || codeMatch || nameMatch;

      const matchesArea =
        selectedArea === 'ALL' ||
        areaName.includes(selectedArea.toUpperCase()) ||
        (selectedArea === 'UPD' && areaName.includes('UPD')) ||
        (selectedArea === 'INFORMATICA' && (areaName.includes('INFOR') || areaName.includes('TI'))) ||
        (selectedArea === 'SALA_CIVIL' && (areaName.includes('SALA') || areaName.includes('CIVIL')));

      return matchesSearch && matchesArea;
    });
  }, [allProcedures, search, selectedArea]);

  // Agrupación por estante (Informática, UPD, Segunda Sala Civil y dinámicas)
  const groupedByArea = useMemo(() => {
    const groups: Record<string, typeof filteredProcedures> = {
      INFORMÁTICA: [],
      UPD: [],
      'SEGUNDA SALA CIVIL': [],
    };

    for (const p of filteredProcedures) {
      const area = (p.areaNombreCustom || p.area?.nombre || 'OTRAS ÁREAS').toUpperCase();
      if (area.includes('INFOR') || area.includes('TI')) {
        groups.INFORMÁTICA.push(p);
      } else if (area.includes('UPD') || area.includes('CALIDAD')) {
        groups.UPD.push(p);
      } else if (area.includes('SALA') || area.includes('CIVIL')) {
        groups['SEGUNDA SALA CIVIL'].push(p);
      } else {
        if (!groups[area]) {
          groups[area] = [];
        }
        groups[area].push(p);
      }
    }

    return groups;
  }, [filteredProcedures]);

  // Paso 1 -> Paso 2: Al hacer clic en un archivador del estante, ir a su carátula
  const handleSelectProcedimiento = (p: Procedimiento) => {
    setSelectedProceso(p);
    setFlowStep('portada');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Paso 2 -> Paso 3: Al hacer clic en "Abrir procedimiento", ir al libro abierto
  const handleOpenProcedure = () => {
    setFlowStep('abierto');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Volver a la Biblioteca (Paso 1)
  const handleBackToLibrary = () => {
    setFlowStep('biblioteca');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Volver a la Carátula (Paso 2)
  const handleBackToCover = () => {
    setFlowStep('portada');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Abrir compendio general de procedimientos como libro
  const handleOpenCompendioGeneral = () => {
    const compendioProc: any = {
      id: 9999,
      codigo: 'MANUAL-SGC-001',
      nombre: 'Compendio General de Procedimientos Institucionales ISO 9001:2015',
      version: '2026.1',
      esPrincipal: true,
      activo: true,
      area: { id: 1, nombre: 'Gestión Integral de Calidad', activo: true },
      pathPdf: '/media/PROCEDIMIENTO DE REQUERIMIENTO Y ASIGNACION DE EQUIPOS INFORMATICOS.pdf',
      objetivo: 'Documento unificado y compendio que consolida los procedimientos vigentes del Distrito Judicial.',
      alcance: 'Todas las Unidades de Gestión Jurisdiccionales y Administrativas.',
      pathFormatos: ['/media/PROCEDIMIENTO DE REQUERIMIENTO Y ASIGNACION DE EQUIPOS INFORMATICOS.pdf'],
    };
    setSelectedProceso(compendioProc);
    setFlowStep('portada');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearFilters = () => {
    setSearch('');
    setSelectedArea('ALL');
  };

  const hasActiveFilters = Boolean(search || selectedArea !== 'ALL');

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        {/* HEADER CON BREADCRUMBS ADAPTATIVOS AL FLUJO */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 border-b px-4 bg-background">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/inicio">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />

                <BreadcrumbItem>
                  {flowStep === 'biblioteca' ? (
                    <BreadcrumbPage>Procedimientos</BreadcrumbPage>
                  ) : (
                    <button
                      type="button"
                      onClick={handleBackToLibrary}
                      className="hover:text-foreground text-muted-foreground transition-colors cursor-pointer"
                    >
                      Procedimientos
                    </button>
                  )}
                </BreadcrumbItem>

                {flowStep !== 'biblioteca' && selectedProceso && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      {flowStep === 'portada' ? (
                        <BreadcrumbPage className="font-mono font-bold text-red-600">
                          {selectedProceso.codigo}
                        </BreadcrumbPage>
                      ) : (
                        <button
                          type="button"
                          onClick={handleBackToCover}
                          className="hover:text-foreground font-mono text-muted-foreground font-bold transition-colors cursor-pointer"
                        >
                          {selectedProceso.codigo}
                        </button>
                      )}
                    </BreadcrumbItem>
                  </>
                )}

                {flowStep === 'abierto' && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>Visualización</BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                )}
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          {/* TOGGLE VISTA: ESTANTES VS TABLA (SÓLO ACTIVO EN MODO BIBLIOTECA) */}
          {flowStep === 'biblioteca' && (
            <div className="flex items-center gap-2">
              <div className="flex items-center border rounded-lg p-0.5 bg-muted/40">
                <Button
                  variant={viewMode === 'estantes' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('estantes')}
                  className={`h-7 px-3 text-xs gap-1.5 font-semibold ${viewMode === 'estantes'
                    ? 'bg-red-700 text-white hover:bg-red-800'
                    : 'text-muted-foreground'
                    }`}
                >
                  <Library className="h-3.5 w-3.5" />
                  <span>Biblioteca</span>
                </Button>
                <Button
                  variant={viewMode === 'tabla' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('tabla')}
                  className={`h-7 px-3 text-xs gap-1.5 font-semibold ${viewMode === 'tabla'
                    ? 'bg-red-700 text-white hover:bg-red-800'
                    : 'text-muted-foreground'
                    }`}
                >
                  <TableIcon className="h-3.5 w-3.5" />
                  <span>Tabla</span>
                </Button>
              </div>
            </div>
          )}
        </header>

        {/* CONTENEDOR PRINCIPAL */}
        <div className="flex flex-1 flex-col gap-5 p-4 md:p-6 max-w-7xl mx-auto w-full">
          {/* ========================================================= */}
          {/* PASO 1: BIBLIOTECA DE ESTANTES */}
          {/* ========================================================= */}
          {flowStep === 'biblioteca' && (
            <div className="space-y-5 animate-in fade-in-50 duration-300">
              {/* TÍTULO Y BOTONES DE ACCIÓN */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
                    <span>Biblioteca de Procedimientos</span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-red-600/10 text-red-700 border border-red-200">
                      {allProcedures.length} en Base de Datos
                    </span>
                  </h1>
                  <p className="text-sm text-muted-foreground mt-1">
                    Explora los procedimientos del sistema de gestión de calidad.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <Button
                    onClick={handleOpenCompendioGeneral}
                    variant="outline"
                    className="gap-2 border-amber-600/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 font-bold text-xs shadow-xs"
                  >
                    <BookOpen className="h-4 w-4 text-amber-600" />
                    Compendio General
                  </Button>

                  <Button
                    onClick={() => navigate('/inicio/procesos/nuevo')}
                    className="gap-2 bg-red-700 hover:bg-red-800 text-white font-bold shadow-md transition-all active:scale-95 text-xs"
                  >
                    <PlusIcon className="h-4 w-4" />
                    Crear Procedimiento
                  </Button>
                </div>
              </div>

              {/* BARRA DE BÚSQUEDA Y FILTRO POR ÁREA */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                {/* Buscador */}
                <div className="relative flex-1 w-full">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Buscar procedimiento por código o nombre..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10 h-10 text-xs md:text-sm bg-card border shadow-2xs rounded-lg"
                  />
                  {search && (
                    <button
                      onClick={() => setSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Selector por Área */}
                <div className="w-full sm:w-64">
                  <Select value={selectedArea} onValueChange={(val) => setSelectedArea(val || 'ALL')}>
                    <SelectTrigger className="h-10 text-xs md:text-sm bg-card border shadow-2xs rounded-lg font-medium">
                      <SelectValue placeholder="Todas las áreas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Todas las Áreas</SelectItem>
                      <SelectItem value="INFORMATICA">Informática / TI</SelectItem>
                      <SelectItem value="UPD">UPD (Calidad y Planificación)</SelectItem>
                      <SelectItem value="SALA_CIVIL">Segunda Sala Civil</SelectItem>
                      {areasData
                        .filter(
                          (a) => !['INFORMATICA', 'UPD', 'SEGUNDA SALA CIVIL'].includes(a.nombre.toUpperCase())
                        )
                        .map((a) => (
                          <SelectItem key={a.id} value={a.nombre}>
                            {a.nombre}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Botón de limpiar filtros si están activos */}
                {hasActiveFilters && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleClearFilters}
                    className="h-10 text-xs gap-1.5 shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                    Limpiar
                  </Button>
                )}
              </div>

              {/* MODO 1.A: ESTANTES DE MADERA */}
              {viewMode === 'estantes' ? (
                <div className="space-y-6 pt-1">
                  {isLoadingProcesos ? (
                    <div className="p-16 border rounded-xl bg-card shadow-2xs text-center space-y-3">
                      <Loader2 className="h-8 w-8 animate-spin text-red-700 mx-auto" />
                      <p className="text-sm font-semibold text-muted-foreground">
                        Cargando estantes y procedimientos oficiales...
                      </p>
                    </div>
                  ) : (
                    <>
                      {Object.entries(groupedByArea).map(([areaKey, procs]) => {
                        if (selectedArea !== 'ALL' && procs.length === 0) return null;
                        if (procs.length === 0) return null;

                        return (
                          <BookshelfSection
                            key={areaKey}
                            areaNombre={areaKey}
                            procedimientos={procs}
                            onSelectProcedimiento={handleSelectProcedimiento}
                          />
                        );
                      })}

                      {filteredProcedures.length === 0 && (
                        <div className="text-center py-16 border rounded-xl bg-card shadow-2xs space-y-2">
                          <FolderOpen className="h-10 w-10 text-muted-foreground mx-auto opacity-50" />
                          <p className="font-bold text-base text-foreground">
                            No se encontraron procedimientos en la Base de Datos
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Prueba modificando los términos de búsqueda o registra un nuevo procedimiento con el botón superior.
                          </p>
                          <Button variant="outline" size="sm" onClick={handleClearFilters}>
                            Restablecer Filtros
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
                /* MODO 1.B: TABLA TRADICIONAL */
                <div className="pt-1">
                  <ProcesosTable />
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* PASO 2: PORTADA DEL PROCEDIMIENTO (CARÁTULA 3D DEL ARCHIVADOR) */}
          {/* ========================================================= */}
          {flowStep === 'portada' && selectedProceso && (
            <ProcedureCoverView
              procedimiento={selectedProceso}
              onBack={handleBackToLibrary}
              onOpenProcedure={handleOpenProcedure}
            />
          )}

          {/* ========================================================= */}
          {/* PASO 3: PROCEDIMIENTO ABIERTO (FORMATO LIBRO DE 2 PÁGINAS / PDF REAL) */}
          {/* ========================================================= */}
          {flowStep === 'abierto' && selectedProceso && (
            <ProcedureOpenBookView
              procedimiento={selectedProceso}
              onBackToCover={handleBackToCover}
              onBackToLibrary={handleBackToLibrary}
            />
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
export default ProcesosPage;
