import { useNavigate } from 'react-router-dom';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Bell,
  CheckCheck,
  ClipboardList,
  AlertCircle,
  CheckCircle2,
  Send,
  Loader2,
} from 'lucide-react';
import {
  useGetMisNotificacionesQuery,
  useGetConteoNoLeidasQuery,
  useMarcarLeidaMutation,
  useMarcarTodasLeidasMutation,
} from '@/modules/notificacion/api/notificacionApi';

export function NotificacionesPopover() {
  const navigate = useNavigate();
  const { data: conteoData } = useGetConteoNoLeidasQuery(undefined, {
    pollingInterval: 15000, // Poll every 15s
  });
  const { data: notificaciones = [], isLoading } = useGetMisNotificacionesQuery(
    undefined,
    { pollingInterval: 15000 }
  );

  const [marcarLeida] = useMarcarLeidaMutation();
  const [marcarTodasLeidas, { isLoading: isMarkingAll }] =
    useMarcarTodasLeidasMutation();

  const count = conteoData?.conteo || 0;

  const handleClickNotificacion = async (n: (typeof notificaciones)[0]) => {
    if (!n.leida) {
      await marcarLeida(n.id);
    }
    if (n.solicitud && n.solicitud.id) {
      navigate(`/inicio/solicitudes/${n.solicitud.id}`);
    }
  };

  const getIcon = (tipo: string) => {
    switch (tipo) {
      case 'SOLICITUD_NUEVA':
        return <ClipboardList className="h-4 w-4 text-blue-600" />;
      case 'DERIVACION':
        return <Send className="h-4 w-4 text-amber-600" />;
      case 'CONFORMIDAD':
      case 'CIERRE':
        return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
      case 'OBSERVACION':
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Bell className="h-4 w-4 text-slate-600" />;
    }
  };

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="ghost" size="icon" className="relative h-9 w-9">
            <Bell className="h-[18px] w-[18px] text-brand-slate" />
            {count > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-red text-[10px] font-bold text-white ring-2 ring-white">
                {count > 9 ? '9+' : count}
              </span>
            )}
            <span className="sr-only">Notificaciones</span>
          </Button>
        }
      />
      <PopoverContent align="end" className="w-80 sm:w-96 p-0 shadow-lg">
        <div className="flex items-center justify-between border-b px-4 py-3 bg-muted/40">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm">Notificaciones</span>
            {count > 0 && (
              <Badge variant="destructive" className="text-[10px] py-0 px-1.5 h-4">
                {count} nuevas
              </Badge>
            )}
          </div>
          {count > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => marcarTodasLeidas()}
              disabled={isMarkingAll}
              className="text-xs h-7 text-muted-foreground hover:text-foreground gap-1"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Marcar leídas
            </Button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-border">
          {isLoading ? (
            <div className="flex justify-center p-6">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : notificaciones.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              No tienes notificaciones pendientes.
            </div>
          ) : (
            notificaciones.map((n) => (
              <div
                key={n.id}
                onClick={() => handleClickNotificacion(n)}
                className={`p-3.5 flex items-start gap-3 cursor-pointer transition-colors hover:bg-muted/60 ${
                  !n.leida ? 'bg-red-50/40 dark:bg-red-950/20 font-medium' : ''
                }`}
              >
                <div className="mt-0.5 shrink-0 p-1.5 rounded-full bg-muted">
                  {getIcon(n.tipo)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-xs font-semibold text-foreground truncate">
                      {n.titulo}
                    </span>
                    {!n.leida && (
                      <span className="h-1.5 w-1.5 rounded-full bg-red-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {n.mensaje}
                  </p>
                  <span className="text-[10px] text-muted-foreground/80 mt-1 block font-mono">
                    {new Date(n.createdAt).toLocaleDateString()} ·{' '}
                    {new Date(n.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

