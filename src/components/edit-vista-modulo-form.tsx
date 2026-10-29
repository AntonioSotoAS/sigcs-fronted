import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import {
  useGetVistaQuery,
  useUpdateVistaMutation,
} from '@/modules/vista-modulo/api/vistaModuloApi';
import { AVAILABLE_ICONS, renderLucideIcon } from '@/lib/icon-helper';
import toast from 'react-hot-toast';

interface EditVistaModuloFormProps extends React.ComponentProps<'div'> {
  vistaId: number;
}

export function EditVistaModuloForm({
  vistaId,
  className,
  ...props
}: EditVistaModuloFormProps) {
  const navigate = useNavigate();
  const { data: vista, isLoading: isFetching, isError } = useGetVistaQuery(vistaId);
  const [updateVista, { isLoading: isUpdating }] = useUpdateVistaMutation();

  const [icono, setIcono] = useState('LayoutGrid');
  const [seccion, setSeccion] = useState('Principal');
  const [activo, setActivo] = useState(true);

  useEffect(() => {
    if (vista) {
      setIcono(vista.icono || 'LayoutGrid');
      setSeccion(vista.seccion || 'Principal');
      setActivo(vista.activo);
    }
  }, [vista]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const nombre = (formData.get('nombre') as string)?.trim();
    const url = (formData.get('url') as string)?.trim();
    const customSeccion = (formData.get('seccion') as string)?.trim() || seccion;
    const orden = parseInt(formData.get('orden') as string, 10) || 0;
    const descripcion = (formData.get('descripcion') as string)?.trim();

    if (!nombre || !url) {
      toast.error('El nombre y la URL son requeridos.');
      return;
    }

    try {
      await updateVista({
        id: vistaId,
        data: {
          nombre,
          url,
          icono,
          seccion: customSeccion,
          orden,
          descripcion,
          activo,
        },
      }).unwrap();

      toast.success('Vista de módulo actualizada exitosamente');
      navigate('/inicio/vistas-modulo');
    } catch (error: any) {
      console.error('Error al actualizar vista:', error);
      const errorMessage =
        error?.data?.message || 'Hubo un error al actualizar la vista del módulo';
      toast.error(errorMessage);
    }
  };

  if (isFetching) {
    return (
      <Card
        className={cn('w-full max-w-2xl mx-auto flex justify-center items-center h-64', className)}
        {...props}
      >
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </Card>
    );
  }

  if (isError || !vista) {
    return (
      <Card
        className={cn('w-full max-w-2xl mx-auto flex flex-col justify-center items-center h-64 gap-4', className)}
        {...props}
      >
        <p className="text-destructive">Error al cargar la información de la vista.</p>
        <Button variant="outline" onClick={() => navigate('/inicio/vistas-modulo')}>
          Volver
        </Button>
      </Card>
    );
  }

  return (
    <Card className={cn('w-full max-w-2xl mx-auto', className)} {...props}>
      <CardHeader>
        <CardTitle>Editar Vista de Módulo</CardTitle>
        <CardDescription>
          Modifica los parámetros de ruta, visualización y estado de la vista.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
          <FieldGroup>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field className="md:col-span-2">
                <FieldLabel htmlFor="nombre">Nombre de la Vista / Módulo *</FieldLabel>
                <Input
                  id="nombre"
                  name="nombre"
                  defaultValue={vista.nombre}
                  maxLength={100}
                  required
                />
              </Field>

              <Field className="md:col-span-2">
                <FieldLabel htmlFor="url">Ruta / URL en Frontend *</FieldLabel>
                <Input
                  id="url"
                  name="url"
                  defaultValue={vista.url}
                  maxLength={150}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="icono">Ícono</FieldLabel>
                <Select value={icono} onValueChange={(val) => setIcono(val || 'LayoutGrid')}>
                  <SelectTrigger id="icono" className="w-full">
                    <SelectValue>
                      <div className="flex items-center gap-2">
                        {renderLucideIcon(icono, 'h-4 w-4')}
                        <span>{AVAILABLE_ICONS.find((i) => i.value === icono)?.label || icono}</span>
                      </div>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {AVAILABLE_ICONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        <div className="flex items-center gap-2">
                          {renderLucideIcon(opt.value, 'h-4 w-4')}
                          <span>{opt.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="seccion">Sección en Menú</FieldLabel>
                <Input
                  id="seccion"
                  name="seccion"
                  defaultValue={vista.seccion}
                  placeholder="ej. Principal o Configuraciones"
                  maxLength={50}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="orden">Orden de aparición</FieldLabel>
                <Input
                  id="orden"
                  name="orden"
                  type="number"
                  defaultValue={vista.orden}
                  min="0"
                />
              </Field>

              <div className="flex items-center space-x-2 pt-6">
                <Checkbox
                  id="activo"
                  checked={activo}
                  onCheckedChange={(checked) => setActivo(checked as boolean)}
                />
                <label
                  htmlFor="activo"
                  className="text-sm font-medium leading-none cursor-pointer"
                >
                  Vista Activa
                </label>
              </div>

              <Field className="md:col-span-2">
                <FieldLabel htmlFor="descripcion">Descripción (Opcional)</FieldLabel>
                <Textarea
                  id="descripcion"
                  name="descripcion"
                  defaultValue={vista.descripcion || ''}
                  placeholder="Describe el propósito de esta vista..."
                  maxLength={255}
                  rows={3}
                />
              </Field>
            </div>

            <div className="flex justify-end gap-3 mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/inicio/vistas-modulo')}
                disabled={isUpdating}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isUpdating} className="bg-red-700 hover:bg-red-800 text-white">
                {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar Cambios
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

