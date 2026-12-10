import { useMemo } from "react"
import { LoaderCircleIcon } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { PdfUnidosDialog, type BloqueUnido, type DocUnido } from "@/components/procedimientos/PdfUnidosDialog"
import {
  useGetFormatosProcedimientoQuery,
  useGetHistoricosQuery,
  useGetRegistrosProcedimientoQuery,
  type FormatoHistorico,
  type RegistroFormato,
} from "@/modules/formato/api/formatoApi"

const fecha = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${a}`
}
const numeroAnexo = (t?: string | null) => Number(/(\d+)/.exec(t ?? "")?.[1] ?? 999)
const GENERAL = "__general"

/**
 * Evidencias de un indicador: primero el PDF del indicador y luego, por cada
 * anexo relacionado, los PDF históricos y los registros firmados en el sistema
 * (solicitudes) cuya fecha cae dentro del periodo del indicador.
 */
export function EvidenciasIndicadorDialog({ indicador, procedimiento, onClose }: {
  indicador: FormatoHistorico
  procedimiento: { id: number; codigo: string }
  onClose: () => void
}) {
  const desde = indicador.fechaDocumento.slice(0, 10)
  const hasta = (indicador.fechaHasta ?? indicador.fechaDocumento).slice(0, 10)
  const { data: historicos = [], isLoading: l1 } = useGetHistoricosQuery(procedimiento.id)
  const { data: registros = [], isLoading: l2 } = useGetRegistrosProcedimientoQuery({ procedimientoId: procedimiento.id, desde, hasta })
  const { data: formatos = [], isLoading: l3 } = useGetFormatosProcedimientoQuery({ procedimientoId: procedimiento.id })
  const cargando = l1 || l2 || l3

  const { bloques, resumen } = useMemo(() => {
    // Anexos que cubre el indicador (si no marcó ninguno: todos los que tengan evidencias)
    const elegidos = indicador.anexos.map((a) => a.codigo)
    const todos = elegidos.length === 0
    const info = new Map<string, { anexo: string; nombre: string }>()
    formatos.forEach((f) => info.set(f.codigo, { anexo: f.anexo ?? f.codigo, nombre: f.nombre }))
    historicos.forEach((h) => h.anexos.forEach((a) => { if (!info.has(a.codigo)) info.set(a.codigo, { anexo: a.anexo ?? a.codigo, nombre: a.nombre }) }))
    indicador.anexos.forEach((a) => info.set(a.codigo, { anexo: a.anexo ?? a.codigo, nombre: a.nombre }))

    const grupos = new Map<string, { hist: FormatoHistorico[]; regs: RegistroFormato[] }>()
    const grupo = (c: string) => {
      if (!grupos.has(c)) grupos.set(c, { hist: [], regs: [] })
      return grupos.get(c)!
    }
    elegidos.forEach((c) => grupo(c))

    // Históricos cuyo periodo se cruza con el del indicador
    const enPeriodo = (h: FormatoHistorico) => h.fechaDocumento.slice(0, 10) <= hasta && (h.fechaHasta ?? h.fechaDocumento).slice(0, 10) >= desde
    for (const h of historicos) {
      if (h.tipo === "INDICADOR" || !enPeriodo(h)) continue
      if (!h.anexos.length) { if (todos) grupo(GENERAL).hist.push(h); continue }
      const c = h.anexos.map((a) => a.codigo).find((x) => todos || elegidos.includes(x))
      if (c) grupo(c).hist.push(h)
    }
    // Registros del sistema (ya filtrados por fecha en el servidor); solo los que tienen PDF firmado
    let sinPdf = 0
    for (const r of registros) {
      const c = r.procedimientoFormato?.codigo ?? r.codigo
      if (!todos && !elegidos.includes(c)) continue
      if (!r.tienePdf) { sinPdf++; continue }
      grupo(c).regs.push(r)
    }

    const orden = [...grupos.keys()].sort((a, b) => {
      if (a === GENERAL) return 1
      if (b === GENERAL) return -1
      return numeroAnexo(info.get(a)?.anexo) - numeroAnexo(info.get(b)?.anexo) || a.localeCompare(b)
    })

    const periodo = `del ${fecha(desde)} al ${fecha(hasta)}`
    const lista: BloqueUnido[] = [{
      id: "indicador",
      separador: {
        etiqueta: `${procedimiento.codigo} · Indicador`,
        grande: "Indicador",
        nombre: indicador.titulo,
        detalle: `Periodo ${periodo}`,
        chip: "Indicador",
      },
      docs: [{ key: `i${indicador.id}`, titulo: indicador.titulo, url: `/formatos-historicos/${indicador.id}/pdf` }],
    }]
    let nHist = 0, nRegs = 0
    for (const c of orden) {
      const g = grupos.get(c)!
      g.hist.sort((x, y) => x.fechaDocumento.localeCompare(y.fechaDocumento) || x.id - y.id)
      g.regs.sort((x, y) => x.createdAt.localeCompare(y.createdAt) || x.id - y.id)
      nHist += g.hist.length
      nRegs += g.regs.length
      const docs: DocUnido[] = [
        ...g.hist.map((h) => ({ key: `h${h.id}`, titulo: `Histórico · ${h.titulo} · ${fecha(h.fechaDocumento)}`, url: `/formatos-historicos/${h.id}/pdf` })),
        ...g.regs.map((r) => ({
          key: `r${r.id}`,
          titulo: `Registro del sistema · ${r.codigo} · ${fecha(r.createdAt)}${r.solicitudId ? ` · Solicitud N° ${r.solicitudId}` : ""}`,
          url: `/formatos-digitales/registros/${r.id}/pdf`,
        })),
      ]
      const a = c === GENERAL ? { anexo: "Anexo general", nombre: "Otros documentos del procedimiento" } : info.get(c) ?? { anexo: c, nombre: "" }
      const partes = [
        g.hist.length && `${g.hist.length} histórico${g.hist.length === 1 ? "" : "s"}`,
        g.regs.length && `${g.regs.length} registro${g.regs.length === 1 ? "" : "s"} del sistema`,
      ].filter(Boolean)
      lista.push({
        id: `a-${c}`,
        separador: {
          etiqueta: `${procedimiento.codigo} · Evidencias ${periodo}`,
          grande: a.anexo,
          nombre: a.nombre,
          codigo: c === GENERAL ? "" : c,
          detalle: partes.length ? partes.join(" · ") : "Sin evidencias en este periodo",
          chip: `${a.anexo} (${docs.length})`,
        },
        docs,
        vacio: "No hay históricos ni registros del sistema de este anexo en el periodo del indicador.",
      })
    }
    const resumen = `Periodo ${periodo} · ${nHist} histórico${nHist === 1 ? "" : "s"} · ${nRegs} registro${nRegs === 1 ? "" : "s"} del sistema`
      + (sinPdf ? ` · ${sinPdf} registro${sinPdf === 1 ? "" : "s"} sin firmar no incluido${sinPdf === 1 ? "" : "s"}` : "")
    return { bloques: lista, resumen }
  }, [indicador, historicos, registros, formatos, desde, hasta, procedimiento.codigo])

  if (cargando) {
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle className="sr-only">Cargando evidencias</DialogTitle>
          <p className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
            <LoaderCircleIcon className="size-4 animate-spin" /> Buscando evidencias del periodo…
          </p>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <PdfUnidosDialog
      open
      onOpenChange={(o) => !o && onClose()}
      titulo={`Evidencias · ${indicador.titulo}`}
      subtitulo={resumen}
      nombreArchivo={`Evidencias ${procedimiento.codigo} ${desde} a ${hasta}.pdf`}
      bloques={bloques}
    />
  )
}
