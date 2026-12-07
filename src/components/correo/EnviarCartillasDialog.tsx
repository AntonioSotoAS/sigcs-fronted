import { useState } from "react"
import { CheckCircle2Icon, CircleAlertIcon, LoaderCircleIcon, MailIcon, SendIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useEnviarAccesoCorreoMutation } from "@/modules/usuario/api/usuarioApi"
import type { Usuario } from "@/modules/usuario/types"
import { mensajeError } from "@/lib/notify"
import { cn } from "@/lib/utils"

type Estado = { tipo: "pendiente" | "enviando" | "ok" | "error" | "omitido"; detalle?: string }

/** Envía la cartilla de acceso por correo a cada usuario seleccionado, uno por uno. */
export function EnviarCartillasDialog({ usuarios, open, onOpenChange, onTerminar }: {
  usuarios: Usuario[]
  open: boolean
  onOpenChange: (o: boolean) => void
  onTerminar?: () => void
}) {
  const [enviarAcceso] = useEnviarAccesoCorreoMutation()
  const [estados, setEstados] = useState<Record<number, Estado>>({})
  const [enCurso, setEnCurso] = useState(false)
  const conCorreo = usuarios.filter((u) => u.correoInstitucional)
  const hecho = Object.values(estados).some((e) => e.tipo === "ok" || e.tipo === "error")
  const ok = Object.values(estados).filter((e) => e.tipo === "ok").length
  const fallos = Object.values(estados).filter((e) => e.tipo === "error").length

  const iniciar = async () => {
    setEnCurso(true)
    const ini: Record<number, Estado> = {}
    usuarios.forEach((u) => { ini[u.id] = u.correoInstitucional ? { tipo: "pendiente" } : { tipo: "omitido", detalle: "Sin correo registrado" } })
    setEstados(ini)
    for (const u of conCorreo) {
      setEstados((p) => ({ ...p, [u.id]: { tipo: "enviando" } }))
      try {
        await enviarAcceso(u.id).unwrap()
        setEstados((p) => ({ ...p, [u.id]: { tipo: "ok", detalle: u.correoInstitucional } }))
      } catch (e) {
        setEstados((p) => ({ ...p, [u.id]: { tipo: "error", detalle: mensajeError(e) } }))
      }
      // Pausa corta entre envíos para no saturar Gmail
      await new Promise((r) => setTimeout(r, 800))
    }
    setEnCurso(false)
    onTerminar?.()
  }

  const cerrar = (o: boolean) => {
    if (enCurso) return
    if (!o) setEstados({})
    onOpenChange(o)
  }

  return (
    <Dialog open={open} onOpenChange={cerrar}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><MailIcon className="h-5 w-5 text-brand-red" />Enviar cartillas por correo</DialogTitle>
          <DialogDescription>
            Cada usuario recibe en su correo su cartilla: dirección del sistema, su usuario y que su contraseña inicial es su DNI.
            {conCorreo.length < usuarios.length && ` ${usuarios.length - conCorreo.length} sin correo registrado se omitirán.`}
          </DialogDescription>
        </DialogHeader>

        <ul className="divide-y rounded-[12px] border">
          {usuarios.map((u) => {
            const e = estados[u.id] ?? (u.correoInstitucional ? { tipo: "pendiente" } : { tipo: "omitido", detalle: "Sin correo registrado" })
            return (
              <li key={u.id} className="flex items-start gap-3 px-3 py-2.5">
                {e.tipo === "enviando" ? <LoaderCircleIcon className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-brand-red" />
                  : e.tipo === "ok" ? <CheckCircle2Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  : e.tipo === "error" || e.tipo === "omitido" ? <CircleAlertIcon className={cn("mt-0.5 h-4 w-4 shrink-0", e.tipo === "error" ? "text-destructive" : "text-amber-600")} />
                  : <MailIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{u.nombres} {u.apellidoPaterno} {u.apellidoMaterno}</p>
                  <p className={cn("truncate text-xs", e.tipo === "error" ? "text-destructive" : e.tipo === "omitido" ? "text-amber-700" : "text-muted-foreground")}>
                    {e.tipo === "ok" ? `Enviado a ${e.detalle}` : e.detalle ?? `${u.correoInstitucional} · @${u.username}`}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>

        {hecho && !enCurso && (
          <p className="text-sm"><strong className="text-emerald-700">{ok} enviado{ok === 1 ? "" : "s"}</strong>{fallos > 0 && <> · <strong className="text-destructive">{fallos} con error</strong></>}</p>
        )}

        <DialogFooter>
          <Button variant="outline" disabled={enCurso} onClick={() => cerrar(false)}>{hecho ? "Cerrar" : "Cancelar"}</Button>
          {!hecho && (
            <Button className="gap-1.5" disabled={enCurso || !conCorreo.length} onClick={() => void iniciar()}>
              {enCurso ? <LoaderCircleIcon className="h-4 w-4 animate-spin" /> : <SendIcon className="h-4 w-4" />}
              Enviar {conCorreo.length} cartilla{conCorreo.length === 1 ? "" : "s"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
