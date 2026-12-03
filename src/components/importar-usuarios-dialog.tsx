import { useRef, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import {
  CheckCircle2Icon,
  DownloadIcon,
  FileSpreadsheetIcon,
  Loader2,
  UploadIcon,
  XCircleIcon,
} from "lucide-react"
import toast from "react-hot-toast"
import { getApiBaseUrl } from "@/store/api/baseApi"
import { useAppSelector } from "@/store/hooks"
import { useImportarUsuariosMutation } from "@/modules/usuario/api/usuarioApi"
import type { ResultadoImportacionUsuarios } from "@/modules/usuario/types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ImportarUsuariosDialog({ open, onOpenChange }: Props) {
  const token = useAppSelector((s) => s.auth?.token) || localStorage.getItem("token")
  const [importar, { isLoading }] = useImportarUsuariosMutation()
  const [archivo, setArchivo] = useState<File | null>(null)
  const [resultado, setResultado] = useState<ResultadoImportacionUsuarios | null>(null)
  const [descargando, setDescargando] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const reiniciar = () => {
    setArchivo(null)
    setResultado(null)
    if (inputRef.current) inputRef.current.value = ""
  }

  const cerrar = (v: boolean) => {
    if (!v) reiniciar()
    onOpenChange(v)
  }

  const descargarPlantilla = async () => {
    setDescargando(true)
    try {
      const res = await fetch(`${getApiBaseUrl()}/usuario/importacion/plantilla`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (!res.ok) throw new Error(`Error ${res.status}`)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "plantilla-usuarios.xlsx"
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error(e)
      toast.error("No se pudo descargar la plantilla")
    } finally {
      setDescargando(false)
    }
  }

  const subir = async () => {
    if (!archivo) return
    try {
      const r = await importar(archivo).unwrap()
      setResultado(r)
      if (r.creados > 0) toast.success(`${r.creados} usuario(s) creado(s)`)
      if (r.errores.length > 0) toast.error(`${r.errores.length} fila(s) con errores`)
    } catch (error: any) {
      toast.error(error?.data?.message || "Error al importar el archivo")
    }
  }

  return (
    <Dialog open={open} onOpenChange={cerrar}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheetIcon className="h-5 w-5 text-green-700" />
            Importar usuarios desde Excel
          </DialogTitle>
          <DialogDescription>
            Descarga la plantilla, llénala y súbela. La contraseña inicial de cada usuario será su DNI
            y se le pedirá cambiarla al ingresar.
          </DialogDescription>
        </DialogHeader>

        {!resultado ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between rounded-xl border p-4">
              <div>
                <p className="font-medium">1. Descarga la plantilla</p>
                <p className="text-muted-foreground text-xs">
                  Incluye listas desplegables con los roles y áreas actuales.
                </p>
              </div>
              <Button variant="outline" onClick={descargarPlantilla} disabled={descargando} className="gap-2">
                {descargando ? <Loader2 className="h-4 w-4 animate-spin" /> : <DownloadIcon className="h-4 w-4" />}
                Plantilla
              </Button>
            </div>

            <div className="rounded-xl border p-4">
              <p className="font-medium">2. Sube el archivo lleno</p>
              <label
                className="mt-3 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center hover:bg-muted/50"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  const f = e.dataTransfer.files?.[0]
                  if (f) setArchivo(f)
                }}
              >
                <UploadIcon className="h-6 w-6 text-muted-foreground" />
                <span className="text-sm">
                  {archivo ? <b>{archivo.name}</b> : "Haz clic o arrastra aquí el archivo .xlsx"}
                </span>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  className="hidden"
                  onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border p-3">
                <p className="text-2xl font-semibold">{resultado.totalFilas}</p>
                <p className="text-muted-foreground text-xs">Filas leídas</p>
              </div>
              <div className="rounded-xl border border-green-200 bg-green-50 p-3">
                <p className="text-2xl font-semibold text-green-700">{resultado.creados}</p>
                <p className="text-xs text-green-700">Creados</p>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                <p className="text-2xl font-semibold text-red-700">{resultado.errores.length}</p>
                <p className="text-xs text-red-700">Con errores</p>
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto rounded-xl border">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-muted">
                  <tr className="text-left">
                    <th className="p-2">Fila</th>
                    <th className="p-2">DNI</th>
                    <th className="p-2">Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {resultado.errores.map((e) => (
                    <tr key={`e-${e.fila}`} className="border-t">
                      <td className="p-2">{e.fila}</td>
                      <td className="p-2 font-mono">{e.dni ?? "-"}</td>
                      <td className="p-2 text-red-700">
                        <XCircleIcon className="mr-1 inline h-3 w-3" />
                        {e.motivo}
                      </td>
                    </tr>
                  ))}
                  {resultado.usuariosCreados.map((u) => (
                    <tr key={`c-${u.fila}`} className="border-t">
                      <td className="p-2">{u.fila}</td>
                      <td className="p-2 font-mono">{u.dni}</td>
                      <td className="p-2 text-green-700">
                        <CheckCircle2Icon className="mr-1 inline h-3 w-3" />
                        {u.nombre} — usuario <b>{u.username}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <DialogFooter>
          {!resultado ? (
            <>
              <Button variant="outline" onClick={() => cerrar(false)}>
                Cancelar
              </Button>
              <Button onClick={subir} disabled={!archivo || isLoading} className="gap-2">
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadIcon className="h-4 w-4" />}
                Importar
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={reiniciar}>
                Importar otro archivo
              </Button>
              <Button onClick={() => cerrar(false)}>Cerrar</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
