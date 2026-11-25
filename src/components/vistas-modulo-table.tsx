import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
  Loader2,
  Search,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  useGetVistasQuery,
  useDeleteVistaMutation,
} from '@/modules/vista-modulo/api/vistaModuloApi';
import { renderLucideIcon } from '@/lib/icon-helper';
import toast from 'react-hot-toast';

export function VistasModuloTable() {
  const navigate = useNavigate();
  const { data: vistas = [], isLoading, isError } = useGetVistasQuery();
  const [deleteVista, { isLoading: isDeleting }] = useDeleteVistaMutation();

  const [search, setSearch] = useState('');
  const [vistaToDelete, setVistaToDelete] = useState<number | null>(null);

  const filteredVistas = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return vistas;
    return vistas.filter(
      (v) =>
        v.nombre.toLowerCase().includes(q) ||
        v.url.toLowerCase().includes(q) ||
        (v.seccion && v.seccion.toLowerCase().includes(q)) ||
        (v.descripcion && v.descripcion.toLowerCase().includes(q))
    );
  }, [vistas, search]);

  const confirmDelete = async () => {
    if (vistaToDelete === null) return;
    try {
      await deleteVista(vistaToDelete).unwrap();
      toast.success('Vista eliminada exitosamente');
    } catch (error: any) {
      console.error('Error al eliminar vista:', error);
      toast.error(error?.data?.message || 'Hubo un error al eliminar la vista');
    } finally {
      setVistaToDelete(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-8 text-center text-destructive">
        Error al cargar las vistas de módulos.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre, URL o sección..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
        <div className="text-sm text-muted-foreground">
          Total de vistas: <span className="font-semibold text-foreground">{filteredVistas.length}</span>
        </div>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">ID</TableHead>
              <TableHead className="w-[60px]">Ícono</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Ruta / URL</TableHead>
              <TableHead>Sección</TableHead>
              <TableHead className="w-[80px] text-center">Orden</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead data-acciones className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredVistas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">
                  No se encontraron vistas de módulos.
                </TableCell>
              </TableRow>
            ) : (
              filteredVistas.map((vista) => (
                <TableRow key={vista.id}>
                  <TableCell className="font-medium">{vista.id}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center h-8 w-8 rounded bg-muted/60 text-muted-foreground">
                      {renderLucideIcon(vista.icono, 'h-4 w-4')}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">{vista.nombre}</div>
                    {vista.descripcion && (
                      <div className="text-xs text-muted-foreground truncate max-w-[240px]">
                        {vista.descripcion}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <code className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded">
                      {vista.url}
                    </code>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal">
                      {vista.seccion || 'Principal'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center font-mono text-sm">
                    {vista.orden}
                  </TableCell>
                  <TableCell>
                    <Badge variant={vista.activo ? 'default' : 'secondary'}>
                      {vista.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            className="h-8 w-8 p-0"
                            disabled={isDeleting}
                          >
                            <span className="sr-only">Abrir menú</span>
                            <MoreHorizontalIcon className="h-4 w-4" />
                          </Button>
                        }
                      />
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() =>
                            navigate(`/inicio/vistas-modulo/editar/${vista.id}`)
                          }
                        >
                          <PencilIcon className="mr-2 h-4 w-4" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                          onClick={() => setVistaToDelete(vista.id)}
                        >
                          <Trash2Icon className="mr-2 h-4 w-4" />
                          Eliminar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <ConfirmDialog
          open={vistaToDelete !== null}
          onOpenChange={(open) => !open && setVistaToDelete(null)}
          title="¿Eliminar Vista del Módulo?"
          description="Esta acción eliminará esta vista del catálogo y de cualquier rol asignado. ¿Deseas continuar?"
          onConfirm={confirmDelete}
          isDangerous={true}
          isLoading={isDeleting}
        />
      </div>
    </div>
  );
}

