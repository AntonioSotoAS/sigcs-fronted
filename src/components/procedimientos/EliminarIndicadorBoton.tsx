import { useState } from "react"
import toast from "react-hot-toast"
import { Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useRetirarHistoricoMutation, type FormatoHistorico } from "@/modules/formato/api/formatoApi"
import { useAppSelector } from "@/store/hooks"
import { esSuperadmin } from "@/modules/auth/utils/es-superadmin"
import { mensajeError } from "@/lib/notify"

/** Eliminar un indicador: solo lo ve (y solo lo permite el backend a) el superadmin. */
export function EliminarIndicadorBoton({ h }: { h: FormatoHistorico }) {
  const superadmin = esSuperadmin(useAppSelector((s) => s.auth.user))
  const [retirar, { isLoading }] = useRetirarHistoricoMutation()
  const [abierto, setAbierto] = useState(false)
  if (!superadmin) return null

  const confirmar = async () => {
    try {
      await retirar(h.id).unwrap()
      toast.success("Indicador eliminado. Quedó registrado quién lo eliminó y cuándo.")
    } catch (e) {
      toast.error(mensajeError(e))
    } finally {
      setAbierto(false)
    }
  }

  return (
    <>
      <Button type="button" variant="ghost" size="icon" aria-label="Eliminar indicador" title="Eliminar indicador" onClick={() => setAbierto(true)}>
        <Trash2Icon className="h-4 w-4 text-destructive" />
      </Button>
      <ConfirmDialog
        open={abierto}
        onOpenChange={(o) => { if (!o) setAbierto(false) }}
        title="¿Eliminar este indicador?"
        description={`«${h.titulo}» dejará de mostrarse${h.estadoVisado === "VISADO" ? " (también en el procedimiento, aunque esté visado)" : ""}. Por trazabilidad, el archivo se conserva y queda registrado quién lo eliminó y la fecha.`}
        confirmText="Eliminar"
        onConfirm={() => void confirmar()}
        isDangerous
        isLoading={isLoading}
      />
    </>
  )
}
