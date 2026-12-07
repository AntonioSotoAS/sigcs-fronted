import { useState } from "react"
import toast from "react-hot-toast"
import { CheckCircle2Icon, CircleAlertIcon, LoaderCircleIcon, MailIcon, SendIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useEnviarCorreoPruebaMutation, useGetEstadoCorreoQuery } from "@/modules/correo/correoApi"
import { mensajeError } from "@/lib/notify"

/** Comprueba la conexión con Gmail y envía un correo de prueba a la dirección que se indique. */
export function ProbarCorreoDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: estado, isFetching, error, refetch } = useGetEstadoCorreoQuery(undefined, { skip: !open })
  const [enviar, { isLoading: enviando }] = useEnviarCorreoPruebaMutation()
  const [para, setPara] = useState("")
  const valido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(para.trim())

  const probar = async () => {
    try {
      await enviar({ para: para.trim() }).unwrap()
      toast.success(`Correo de prueba enviado a ${para.trim()}. Revisa la bandeja (y spam).`)
    } catch (e) {
      toast.error(mensajeError(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><MailIcon className="h-5 w-5 text-brand-red" />Probar correo</DialogTitle>
          <DialogDescription>Verifica la conexión con Gmail y envía un correo de prueba.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-[10px] border px-3 py-2.5 text-sm">
            {isFetching ? (
              <span className="flex items-center gap-2 text-muted-foreground"><LoaderCircleIcon className="h-4 w-4 animate-spin" />Comprobando conexión…</span>
            ) : error ? (
              <span className="flex items-start gap-2 text-destructive"><CircleAlertIcon className="mt-0.5 h-4 w-4 shrink-0" />{mensajeError(error)}</span>
            ) : estado && !estado.configurado ? (
              <span className="flex items-start gap-2 text-amber-700"><CircleAlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                Falta configurar MAIL_USER y MAIL_PASS en el .env del backend.</span>
            ) : estado?.ok ? (
              <span className="flex items-start gap-2 text-emerald-700"><CheckCircle2Icon className="mt-0.5 h-4 w-4 shrink-0" />
                Conectado. Se envía como <strong className="ml-1">{estado.remitente}</strong></span>
            ) : null}
            {!isFetching && <button type="button" className="mt-1 block text-xs font-semibold text-brand-red hover:underline" onClick={() => void refetch()}>Volver a comprobar</button>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="correo-prueba" className="text-sm font-medium">Enviar prueba a</label>
            <Input id="correo-prueba" type="email" placeholder="nombre@pj.gob.pe" value={para} onChange={(e) => setPara(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && valido && !enviando) void probar() }} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cerrar</Button>
          <Button className="gap-1.5" disabled={!valido || enviando} onClick={() => void probar()}>
            {enviando ? <LoaderCircleIcon className="h-4 w-4 animate-spin" /> : <SendIcon className="h-4 w-4" />}Enviar prueba
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
