import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { AreaCombobox } from "@/components/area-combobox"
import { useAsignarAreaMutation } from "@/modules/unidad-gestion/api/unidadGestionApi"
import { TipoGestion } from "@/modules/unidad-gestion/types"
import { Loader2 } from "lucide-react"
import toast from "react-hot-toast"

interface AsignarAreaModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unidadGestionId: number;
  tipo: TipoGestion;
}

export function AsignarAreaModal({ open, onOpenChange, unidadGestionId, tipo }: AsignarAreaModalProps) {
  const [areaId, setAreaId] = useState<number | undefined>();
  const [asignarArea, { isLoading }] = useAsignarAreaMutation();

  const getTipoLabel = (tipo: TipoGestion) => {
    switch (tipo) {
      case TipoGestion.ESTRATEGICO: return "Estratégica";
      case TipoGestion.OPERATIVO: return "Operativa";
      case TipoGestion.APOYO: return "de Apoyo";
      default: return "";
    }
  }

  const handleConfirm = async () => {
    if (!areaId) {
      toast.error("Por favor selecciona un área");
      return;
    }

    try {
      await asignarArea({
        id: unidadGestionId,
        data: {
          areaId,
          tipo,
          orden: 0
        }
      }).unwrap();
      
      toast.success("Área asignada exitosamente");
      setAreaId(undefined);
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error al asignar área:", error);
      const errorMessage = error?.data?.message || "Error al asignar el área";
      toast.error(errorMessage);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Asignar área {getTipoLabel(tipo)}</DialogTitle>
          <DialogDescription>
            Selecciona el área que formará parte de la estructura de procesos de esta unidad.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-6 pt-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">Buscar y seleccionar área</label>
            <input type="number" min={1} className="border rounded bg-background p-2" value={areaId||''} onChange={e=>setAreaId(Number(e.target.value)||undefined)} disabled={isLoading} aria-label="ID del área existente" placeholder="ID del área existente"/>
            <p className="text-xs text-muted-foreground">Indica el ID de un área existente. La API validará la asociación con esta unidad.</p>
          </div>
          
          <div className="flex justify-end gap-3">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancelar
            </Button>

            <Button type="button" onClick={handleConfirm} disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Asignar área
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
