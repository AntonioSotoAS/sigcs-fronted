import { useState } from "react"
import { Check, ChevronsUpDown, GitBranch } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useGetProcedimientosQuery } from "@/modules/procedimiento/api/procedimientoApi"

export interface ProcedimientoComboboxProps {
  value?: number
  onChange: (value?: number) => void
  disabled?: boolean
  areaId?: number
  onlyPrincipal?: boolean
}

export function ProcedimientoCombobox({ value, onChange, disabled, areaId, onlyPrincipal }: ProcedimientoComboboxProps) {
  const [open, setOpen] = useState(false)
  const { data: allProcedimientos = [], isLoading } = useGetProcedimientosQuery()

  const procedimientos = allProcedimientos.filter((p) => {
    if (areaId && p.area?.id !== areaId) return false
    if (onlyPrincipal && !p.esPrincipal) return false
    return true
  })

  const selectedProc = allProcedimientos.find((p) => p.id === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled || isLoading}
        className="w-full justify-between font-normal text-left h-10 border rounded-md px-3 py-2 flex items-center bg-background text-sm cursor-pointer hover:bg-accent/40"
      >
        {selectedProc ? (
          <span className="truncate flex items-center gap-2">
            <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-bold">
              {selectedProc.codigo}
            </span>
            <span className="truncate">{selectedProc.nombre}</span>
          </span>
        ) : (
          <span className="text-muted-foreground flex items-center gap-2">
            <GitBranch className="h-4 w-4" />
            Seleccionar procedimiento...
          </span>
        )}
        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-[350px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar procedimiento..." />
          <CommandList>
            <CommandEmpty>No se encontraron procedimientos.</CommandEmpty>
            <CommandGroup>
              {procedimientos.map((proc) => (
                <CommandItem
                  key={proc.id}
                  value={`${proc.codigo} ${proc.nombre}`}
                  onSelect={() => {
                    onChange(proc.id === value ? undefined : proc.id)
                    setOpen(false)
                  }}
                  className="flex items-center gap-2 py-2"
                >
                  <Check
                    className={cn(
                      "h-4 w-4 shrink-0",
                      value === proc.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                    {proc.codigo}
                  </span>
                  <div className="flex flex-col truncate">
                    <span className="font-semibold text-xs truncate">{proc.nombre}</span>
                    {proc.area?.nombre && (
                      <span className="text-[10px] text-muted-foreground">Área: {proc.area.nombre}</span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export const ProcesoCombobox = ProcedimientoCombobox;
