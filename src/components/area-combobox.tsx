import {gestionActivaId} from '@/modules/archivos/archivoLogic';
import * as React from "react"
import { Check, ChevronsUpDown, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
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
import { useGetAreasQuery } from "@/modules/area/api/areaApi"

interface AreaComboboxProps {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  disabled?: boolean;
  excludeIds?: number[];
}

export function AreaCombobox({ value, onChange, disabled, excludeIds = [] }: AreaComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const { currentData: areas = [], isLoading, isError } = useGetAreasQuery(gestionActivaId() ?? undefined)

  const options = React.useMemo(() => {
    return areas
      .filter(area => area.activo && !excludeIds.includes(area.id))
      .map((area) => ({
        value: area.id,
        label: area.nombre
      }))
  }, [areas, excludeIds])

  const selectedOption = options.find((opt) => opt.value === value)

  if(isError) return <div className="space-y-2"><input aria-label="ID del área existente" className="border rounded p-2 bg-background w-full" type="number" min={1} value={value||''} disabled={disabled} placeholder="ID del área existente" onChange={e=>onChange(Number(e.target.value)||undefined)}/><p className="text-xs text-muted-foreground">El listado no está disponible en este contexto. Indica el ID de un área existente; el servidor validará la asociación.</p></div>;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              "w-full justify-between font-normal",
              !value && "text-muted-foreground"
            )}
            disabled={disabled || isLoading}
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Cargando áreas...
              </span>
            ) : selectedOption ? (
              selectedOption.label
            ) : (
              "Selecciona un área..."
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        }
      />
      <PopoverContent className="w-full p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar área..." />
          <CommandList>
            <CommandEmpty>No se encontró ninguna área.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.label}
                  onSelect={() => {
                    onChange(option.value === value ? undefined : option.value)
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === option.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {option.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

