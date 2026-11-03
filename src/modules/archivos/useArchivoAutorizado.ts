import { useCallback, useEffect, useState } from 'react';
import { useArchivoProtegidoMutation } from './archivosApi';
import { errorMensaje, gestionActivaId } from './archivoLogic';
import { useAppSelector } from '@/store/hooks';
import toast from 'react-hot-toast';
export function useArchivoAutorizado() {
    const [obtener, { isLoading }] = useArchivoProtegidoMutation();
    const gestionId = gestionActivaId();
    const token = useAppSelector(s => s.auth.token);
    const descargar = useCallback(async (url: string, nombre = 'archivo', preview = false) => {
        if (!token)
            return;
        // Reserva la pestaña dentro del gesto del usuario para evitar el bloqueo de ventanas.
        const tab = preview ? window.open('about:blank', '_blank') : null;
        if (tab)
            tab.opener = null;
        let objectUrl: string | undefined;
        try {
            objectUrl = await obtener({ url, gestionId, pdf: preview && /\/(pdf|manual)$/.test(url) }).unwrap();
            if (gestionId !== gestionActivaId() || localStorage.getItem('token') !== token) {
                if (tab)
                    tab.close();
                URL.revokeObjectURL(objectUrl);
                return;
            }
            if (tab)
                tab.location.replace(objectUrl);
            else {
                const a = document.createElement('a');
                a.href = objectUrl;
                a.download = nombre;
                a.click();
            }
            const ownedUrl = objectUrl;
            window.setTimeout(() => URL.revokeObjectURL(ownedUrl), preview ? 300000 : 10000);
        }
        catch (e) {
            if (tab)
                tab.close();
            if (objectUrl)
                URL.revokeObjectURL(objectUrl);
            toast.error(errorMensaje(e));
        }
    }, [obtener, gestionId, token]);
    return { descargar, isLoading };
}
export function usePdfProcedimiento(procedimientoId?: number, enabled = true) {
    const [obtener] = useArchivoProtegidoMutation();
    const [state, setState] = useState<{
        key: string;
        url: string | null;
        error: string | null;
    }>({ key: '', url: null, error: null });
    const token = useAppSelector(s => s.auth.token);
    const gestionId = gestionActivaId();
    const key = `${procedimientoId}:${gestionId}:${token}:${enabled}`;
    useEffect(() => {
        let alive = true;
        let owned: string | null = null;
        if (enabled && procedimientoId && token) {
            void obtener({ url: `/procedimiento/${procedimientoId}/pdf`, gestionId, pdf: true }).unwrap().then(url => {
                if (!alive) {
                    URL.revokeObjectURL(url);
                    return;
                }
                owned = url;
                setState({ key, url, error: null });
            }).catch(e => { if (alive)
                setState({ key, url: null, error: errorMensaje(e) }); });
        }
        return () => { alive = false; if (owned)
            URL.revokeObjectURL(owned); };
    }, [procedimientoId, enabled, token, gestionId, obtener, key]);
    return { pdfUrl: state.key === key ? state.url : null, pdfError: state.key === key ? state.error : null };
}
