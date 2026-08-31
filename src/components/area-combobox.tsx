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
  const { data: areas = [], isLoading } = useGetAreasQuery()

  const options = React.useMemo(() => {
    return areas
      .filter(area => !excludeIds.includes(area.id))
      .map((area) => ({
        value: area.id,
        label: area.nombre
      }))
  }, [areas, excludeIds])

  const selectedOption = options.find((opt) => opt.value === value)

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

