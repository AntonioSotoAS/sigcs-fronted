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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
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
          orden: 0 // Default order, you can implement drag-drop ordering later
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
          <DialogTitle>Asignar Área {getTipoLabel(tipo)}</DialogTitle>
          <DialogDescription>
            Selecciona el área que formará parte de la estructura de procesos de esta unidad.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-6 pt-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">Buscar y seleccionar área</label>
            <AreaCombobox 
              value={areaId} 
              onChange={setAreaId} 
              disabled={isLoading} 
            />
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
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Asignar Área
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

