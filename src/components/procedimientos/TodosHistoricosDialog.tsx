import { useMemo } from "react"
import { PdfUnidosDialog, type BloqueUnido } from "@/components/procedimientos/PdfUnidosDialog"
import type { FormatoHistorico } from "@/modules/formato/api/formatoApi"

const fecha = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${a}`
}
const numeroAnexo = (t?: string | null) => Number(/(\d+)/.exec(t ?? "")?.[1] ?? 999)

/** Todos los PDF históricos juntos, agrupados por anexo, con una hoja separadora por anexo. */
export function TodosHistoricosDialog({ historicos, procedimiento, open, onOpenChange }: {
  historicos: FormatoHistorico[]
  procedimiento: { codigo: string }
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const bloques = useMemo<BloqueUnido[]>(() => {
    const m = new Map<string, { anexo: string; codigo: string; nombre: string; items: FormatoHistorico[] }>()
    for (const h of historicos) {
      const a = h.anexos[0]
      const clave = a ? `${a.anexo ?? ""}|${a.codigo}` : "sin"
      if (!m.has(clave)) m.set(clave, { anexo: a?.anexo ?? "Anexo general", codigo: a?.codigo ?? "", nombre: a?.nombre ?? (a ? "" : "Otros documentos del procedimiento"), items: [] })
      m.get(clave)!.items.push(h)
    }
    const lista = [...m.values()]
    lista.forEach((g) => g.items.sort((x, y) => x.fechaDocumento.localeCompare(y.fechaDocumento) || x.id - y.id))
    return lista
      .sort((x, y) => numeroAnexo(x.anexo) - numeroAnexo(y.anexo) || x.codigo.localeCompare(y.codigo))
      .map((g, i) => ({
        id: `h${i}`,
        separador: {
          etiqueta: `${procedimiento.codigo} · Formatos históricos`,
          grande: g.anexo,
          nombre: g.nombre,
          codigo: g.codigo,
          detalle: `${g.items.length} documento${g.items.length === 1 ? "" : "s"} · del ${fecha(g.items[0].fechaDocumento)} al ${fecha(g.items[g.items.length - 1].fechaDocumento)}`,
          chip: `${g.anexo} (${g.items.length})`,
        },
        docs: g.items.map((h) => ({ key: `h${h.id}`, titulo: `${h.titulo} · ${fecha(h.fechaDocumento)}`, url: `/formatos-historicos/${h.id}/pdf` })),
      }))
  }, [historicos, procedimiento.codigo])

  return (
    <PdfUnidosDialog
      open={open}
      onOpenChange={onOpenChange}
      titulo={`Todos los PDF históricos · ${procedimiento.codigo}`}
      subtitulo={`${historicos.length} documento${historicos.length === 1 ? "" : "s"} en ${bloques.length} anexo${bloques.length === 1 ? "" : "s"}, ordenados por fecha`}
      nombreArchivo={`Historicos ${procedimiento.codigo}.pdf`}
      bloques={bloques}
    />
  )
}
