import { useGetTiposDocumentoQuery } from "@/modules/tipo-documento/api/tipoDocumentoApi"
import { Loader2 } from "lucide-react"

interface TipoDocumentoComboboxProps {
  value?: number | string
  onChange: (value: number | string) => void
  disabled?: boolean
  className?: string
}

export function TipoDocumentoCombobox({ value, onChange, disabled, className }: TipoDocumentoComboboxProps) {
  const { data: tipos = [], isLoading } = useGetTiposDocumentoQuery()

  return (
    <select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled || isLoading}
      className={`flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring ${className || ""}`}
    >
      <option value="">Seleccione tipo de documento</option>
      {tipos
        .filter((t) => t.activo)
        .map((t) => (
          <option key={t.id} value={t.id}>
            {t.nombre}
          </option>
        ))}
    </select>
  )
}
