import { useMemo } from "react"
import { useAppSelector } from "@/store/hooks"
import type { ContextoFormato } from "./tipos"

interface PersonaMin { nombres?: string; apellidoPaterno?: string; apellidoMaterno?: string; dni?: string }

interface SolicitudMin {
  id?: number
  codigo?: string
  asunto?: string
  descripcion?: string
  createdAt?: string
  fechaSolicitud?: string
  fechaCreacion?: string
  solicitante?: PersonaMin | null
  areaSolicitante?: { nombre?: string } | null
}

/** Arma el contexto de autocompletado con el usuario en sesión y, si hay, la solicitud y el procedimiento. */
export function useContextoFormato(
  solicitud?: SolicitudMin | null,
  procedimiento?: { id?: number; codigo?: string; version?: string; nombre?: string } | null,
): ContextoFormato {
  const usuario = useAppSelector((s) => s.auth.user)
  return useMemo<ContextoFormato>(
    () => ({
      fecha: new Date(),
      usuario: usuario
        ? {
            nombres: usuario.nombres,
            apellidoPaterno: usuario.apellidoPaterno,
            apellidoMaterno: usuario.apellidoMaterno,
            dni: usuario.dni,
            correo: usuario.correoInstitucional,
            area: usuario.area?.nombre,
            escalafon: usuario.escalafon ?? undefined,
            dependencia: usuario.dependencia ?? undefined,
            cargo: usuario.cargo ?? undefined,
          }
        : undefined,
      solicitud: solicitud
        ? {
            id: solicitud.id,
            codigo: solicitud.codigo,
            asunto: solicitud.asunto,
            descripcion: solicitud.descripcion,
            fecha: solicitud.fechaSolicitud ?? solicitud.fechaCreacion ?? solicitud.createdAt,
            solicitante: solicitud.solicitante ?? undefined,
            areaSolicitante: solicitud.areaSolicitante?.nombre,
          }
        : undefined,
      procedimiento: procedimiento ?? undefined,
    }),
    [usuario, solicitud, procedimiento],
  )
}
