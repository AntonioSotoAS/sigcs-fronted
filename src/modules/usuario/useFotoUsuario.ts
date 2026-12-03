import { useEffect, useState } from 'react';
import { getApiBaseUrl } from '@/store/api/baseApi';
import { useAppSelector } from '@/store/hooks';

// Caché en memoria: fotoUrl -> objectURL (la ruta cambia cada vez que se sube una foto nueva)
const cache = new Map<string, Promise<string | null>>();

/**
 * Devuelve una URL lista para <img src> con la foto del usuario.
 * La foto se pide con el token (el backend no expone /media públicamente).
 */
export function useFotoUsuario(usuarioId?: number, fotoUrl?: string | null): string | null {
  const token = useAppSelector((s) => s.auth?.token) || localStorage.getItem('token');
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    if (!usuarioId || !fotoUrl) {
      setSrc(null);
      return;
    }
    const clave = `${usuarioId}|${fotoUrl}`;
    let p = cache.get(clave);
    if (!p) {
      p = fetch(`${getApiBaseUrl()}/usuario/${usuarioId}/foto`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
        .then((r) => (r.ok ? r.blob() : null))
        .then((b) => (b ? URL.createObjectURL(b) : null))
        .catch(() => null);
      cache.set(clave, p);
      p.then((v) => { if (!v) cache.delete(clave); });
    }
    p.then((v) => vivo && setSrc(v));
    return () => { vivo = false; };
  }, [usuarioId, fotoUrl, token]);

  return src;
}
