import React from 'react';
import {
  LayoutDashboard,
  Layers,
  GitBranch,
  FileText,
  CalendarClock,
  CheckSquare,
  ShieldCheck,
  Users,
  List,
  Building2,
  FileType,
  History,
  LayoutGrid,
  Settings,
  Folder,
  FileCheck,
  Sliders,
  KeyRound,
  Bell,
  BarChart3,
  Compass,
  Database,
  Boxes,
  Tag,
  Cpu,
  Globe,
  BookOpen,
  Briefcase,
  HelpCircle,
  FileSpreadsheet,
  Workflow,
  Lock,
} from 'lucide-react';

export interface IconOption {
  value: string;
  label: string;
}

export const AVAILABLE_ICONS: IconOption[] = [
  { value: 'LayoutDashboardIcon', label: 'Dashboard / Inicio' },
  { value: 'LayersIcon', label: 'Estructura / Áreas' },
  { value: 'GitBranchIcon', label: 'Procedimientos / Ramas' },
  { value: 'FileTextIcon', label: 'Documentos' },
  { value: 'CalendarClock', label: 'Cronogramas' },
  { value: 'CheckSquare', label: 'Tareas / Checklist' },
  { value: 'ShieldCheck', label: 'Roles / Seguridad' },
  { value: 'UsersIcon', label: 'Usuarios' },
  { value: 'ListIcon', label: 'Listas / Categorías' },
  { value: 'Building2', label: 'Edificio / Entidad' },
  { value: 'FileTypeIcon', label: 'Tipos de Documento' },
  { value: 'HistoryIcon', label: 'Historial / Auditoría' },
  { value: 'LayoutGrid', label: 'Módulos / Cuadrícula' },
  { value: 'Settings', label: 'Configuración' },
  { value: 'Folder', label: 'Carpetas' },
  { value: 'FileCheck', label: 'Archivo Verificado' },
  { value: 'Sliders', label: 'Ajustes' },
  { value: 'KeyRound', label: 'Accesos / Llaves' },
  { value: 'Bell', label: 'Notificaciones' },
  { value: 'BarChart3', label: 'Reportes / Métricas' },
  { value: 'Compass', label: 'Guía / Brújula' },
  { value: 'Database', label: 'Base de Datos' },
  { value: 'Boxes', label: 'Paquetes / Cajas' },
  { value: 'Tag', label: 'Etiquetas' },
  { value: 'FileSpreadsheet', label: 'Planillas / Hojas' },
  { value: 'Workflow', label: 'Flujos de Trabajo' },
  { value: 'Lock', label: 'Seguridad' },
];

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  // Lucide direct names and Alias variants
  LayoutDashboardIcon: LayoutDashboard,
  LayoutDashboard: LayoutDashboard,
  LayersIcon: Layers,
  Layers: Layers,
  GitBranchIcon: GitBranch,
  GitBranch: GitBranch,
  FileTextIcon: FileText,
  FileText: FileText,
  CalendarClock: CalendarClock,
  CheckSquare: CheckSquare,
  ShieldCheck: ShieldCheck,
  UsersIcon: Users,
  Users: Users,
  ListIcon: List,
  List: List,
  Building2: Building2,
  FileTypeIcon: FileType,
  FileType: FileType,
  HistoryIcon: History,
  History: History,
  LayoutGrid: LayoutGrid,
  Settings: Settings,
  Folder: Folder,
  FileCheck: FileCheck,
  Sliders: Sliders,
  KeyRound: KeyRound,
  Bell: Bell,
  BarChart3: BarChart3,
  Compass: Compass,
  Database: Database,
  Boxes: Boxes,
  Tag: Tag,
  Cpu: Cpu,
  Globe: Globe,
  BookOpen: BookOpen,
  Briefcase: Briefcase,
  HelpCircle: HelpCircle,
  FileSpreadsheet: FileSpreadsheet,
  Workflow: Workflow,
  Lock: Lock,
};

export function renderLucideIcon(
  iconName?: string,
  className = 'h-4 w-4 shrink-0'
): React.ReactNode {
  if (!iconName) {
    return <LayoutGrid className={className} />;
  }

  const IconComponent = iconMap[iconName] || LayoutGrid;
  return <IconComponent className={className} />;
}

