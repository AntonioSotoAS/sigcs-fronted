import { useEffect } from "react"
import { skipToken } from "@reduxjs/toolkit/query"
import { SelectBuscable } from "@/components/ui/select-buscable"
import { useGetProcedimientosQuery } from "@/modules/procedimiento/api/procedimientoApi"

interface Props {
  gestionId: number | null
  /** Área destino de la solicitud: solo se listan sus procedimientos vigentes. */
  areaId: number | undefined
  value: string
  onChange: (value: string) => void
  id?: string
}

/**
 * Procedimiento que el área destino aplicará a la solicitud.
 * Lo elige quien deriva (coordinador o ingeniero), no el solicitante.
 */
export function SelectorProcedimientoDerivacion({ gestionId, areaId, value, onChange, id = "procedimientoDerivacion" }: Props) {
  const { currentData, isFetching, isError } = useGetProcedimientosQuery(
    gestionId !== null && areaId
      ? { unidadGestionId: gestionId, areaId, soloPrincipales: true, page: 1, limit: 100 }
      : skipToken,
  )

  const procedimientos = (currentData?.items ?? []).filter(
    (p: any) => p.activo && p.esPrincipal === true && p.area?.id === areaId,
  )

  // Si el área tiene un solo procedimiento vigente, se sugiere directamente.
  const unico = procedimientos.length === 1 ? String(procedimientos[0].id) : ""
  useEffect(() => {
    if (!value && unico) onChange(unico)
  }, [value, unico, onChange])

  return (
    <div className="space-y-1.5">
      <SelectBuscable
        id={id}
        value={value}
        onChange={onChange}
        cargando={isFetching}
        disabled={isError}
        buscadorDesde={1}
        opciones={procedimientos.map((p: any) => ({
          value: String(p.id),
          label: p.nombre,
          etiqueta: p.codigo,
          descripcion: p.version ? `Versión ${p.version}` : undefined,
        }))}
        placeholder="Selecciona el procedimiento a aplicar"
        placeholderBusqueda="Buscar por código o nombre…"
        textoVacio="El área no tiene procedimientos vigentes."
      />
      {isError && <p className="text-xs text-destructive">No se pudieron cargar los procedimientos del área.</p>}
    </div>
  )
}
