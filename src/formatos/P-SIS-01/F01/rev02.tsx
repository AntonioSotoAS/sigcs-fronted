import { useState } from "react"
import { z } from "zod"
import toast from "react-hot-toast"
import { DownloadCloudIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useLazyGetRegistrosProcedimientoQuery, type RegistroFormato } from "@/modules/formato/api/formatoApi"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, Casilla, HojaA4, PieOficial, TituloAnexo } from "../../base/documento"
import { Seccion, Texto } from "../../base/campos"
import { celda, celdaCabecera, err, formatearFecha, hoyISO } from "../../base/util"
import { CABECERA_P_SIS_01 } from "../comun"

/**
 * P-SIS-01 · Anexo 2 · Formato de seguimiento de cuentas (P-SIS-01-F01 Rev. 02)
 * Registro interno de Informática. Se puede ARMAR AUTOMÁTICAMENTE con los
 * Anexos 3 y 6 ya llenados en las solicitudes del periodo.
 */

const fila = z.object({
  nOficio: z.string().max(40),
  fecOficio: z.string(),
  fechaSolicitada: z.string(),
  fechaGenerada: z.string(),
  apellidos: z.string().trim().min(2, "Apellidos"),
  nombres: z.string().trim().min(2, "Nombres"),
  dni: z.string().regex(/^\d{8}$/, "DNI de 8 dígitos"),
  mail: z.boolean(),
  int: z.boolean(),
  spij: z.boolean(),
  sij: z.boolean(),
  otro: z.string().max(30),
  obs: z.string().max(200),
  origen: z.string().optional(),
})

const schema = z.object({
  desde: z.string(),
  hasta: z.string(),
  filas: z.array(fila).min(1, "Agrega al menos una cuenta."),
})

type Datos = z.infer<typeof schema>
type Fila = z.infer<typeof fila>

const filaVacia = (): Fila => ({ nOficio: "", fecOficio: "", fechaSolicitada: "", fechaGenerada: "", apellidos: "", nombres: "", dni: "", mail: false, int: false, spij: false, sij: false, otro: "", obs: "" })

/** Convierte los Anexos 3 y 6 de las solicitudes en filas del Anexo 2. */
function filasDesdeRegistros(registros: RegistroFormato[]): Fila[] {
  const filas: Fila[] = []
  for (const r of registros) {
    const fecha = r.createdAt.slice(0, 10)
    const origen = `${r.codigo}#${r.id}`
    if (r.codigo === "P-SIS-01-F02") {
      const d = r.datos as { fecha?: string; apellidosNombres?: string; documentoIdentidad?: string; asunto?: { sistema?: string[]; redes?: string[]; sistemaOtro?: string } }
      const sistema = d.asunto?.sistema ?? []
      const correo = (d.asunto?.redes ?? []).includes("Correo electrónico")
      if (sistema.length === 0 && !correo) continue // no es un pedido de cuenta
      const [apellidos = "", nombres = ""] = (d.apellidosNombres ?? "").split(",").map((x) => x.trim())
      filas.push({ ...filaVacia(), origen, fechaSolicitada: d.fecha ?? fecha, apellidos, nombres, dni: d.documentoIdentidad ?? "", mail: correo, sij: sistema.length > 0, obs: [...sistema, d.asunto?.sistemaOtro].filter(Boolean).join(", ") })
    }
    if (r.codigo === "P-SIS-01-A06") {
      const d = r.datos as { filas?: { apellidos: string; nombres: string; dni: string; servicio: string; perfil: string; accion: string }[] }
      for (const f of d.filas ?? []) {
        filas.push({ ...filaVacia(), origen, fechaSolicitada: fecha, apellidos: f.apellidos, nombres: f.nombres, dni: f.dni, mail: f.servicio === "02", int: f.servicio === "03", obs: `Serv. ${f.servicio} · ${f.perfil}` })
      }
    }
  }
  return filas
}

function Formulario({ valor, onChange, soloLectura, errores, contexto }: PropsFormulario<Datos>) {
  const [buscar, { isFetching }] = useLazyGetRegistrosProcedimientoQuery()
  const [cargado, setCargado] = useState(false)
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  const setFila = (i: number, c: Partial<Fila>) => set({ filas: valor.filas.map((f, k) => (k === i ? { ...f, ...c } : f)) })

  const cargar = async () => {
    const procedimientoId = contexto.procedimiento?.id
    if (!procedimientoId) return toast.error("Abre este formato desde el procedimiento P-SIS-01 para cargar las solicitudes.")
    try {
      const [a3, a6] = await Promise.all([
        buscar({ procedimientoId, codigo: "P-SIS-01-F02", desde: valor.desde, hasta: valor.hasta }).unwrap(),
        buscar({ procedimientoId, codigo: "P-SIS-01-A06", desde: valor.desde, hasta: valor.hasta }).unwrap(),
      ])
      const nuevas = filasDesdeRegistros([...a3, ...a6].filter((r) => r.estado !== "BORRADOR"))
      const existentes = new Set(valor.filas.map((f) => `${f.origen}|${f.dni}`))
      const agregar = nuevas.filter((f) => !existentes.has(`${f.origen}|${f.dni}`))
      set({ filas: [...valor.filas.filter((f) => f.apellidos || f.dni), ...agregar] })
      setCargado(true)
      toast.success(agregar.length ? `${agregar.length} cuenta(s) cargada(s) desde las solicitudes.` : "No hay cuentas nuevas en ese periodo.")
    } catch {
      toast.error("No se pudieron cargar las solicitudes del periodo.")
    }
  }

  const chk = (i: number, k: "mail" | "int" | "spij" | "sij") => (
    <input type="checkbox" aria-label={k} className="size-4 accent-[#A71100]" checked={valor.filas[i][k]} disabled={soloLectura} onChange={(e) => setFila(i, { [k]: e.target.checked })} />
  )

  return (
    <div className="grid gap-4">
      <Seccion titulo="Periodo" descripcion="Elige el periodo y carga las cuentas pedidas en los Anexos 3 y 6 de las solicitudes. Luego completa N° de oficio y fecha generada.">
        <div className="grid items-end gap-4 md:grid-cols-[1fr_1fr_auto]">
          <Texto etiqueta="Desde" tipo="date" valor={valor.desde} soloLectura={soloLectura} onChange={(v) => set({ desde: v })} />
          <Texto etiqueta="Hasta" tipo="date" valor={valor.hasta} soloLectura={soloLectura} onChange={(v) => set({ hasta: v })} />
          {!soloLectura && (
            <Button type="button" variant="outline" className="gap-1.5" disabled={isFetching} onClick={() => void cargar()}>
              <DownloadCloudIcon className="h-4 w-4" />{isFetching ? "Cargando…" : cargado ? "Volver a cargar" : "Cargar desde solicitudes"}
            </Button>
          )}
        </div>
      </Seccion>

      <Seccion titulo={`Cuentas (${valor.filas.length})`}>
        <div className="overflow-x-auto rounded-[12px] border border-border">
          <table className="w-full min-w-[1100px] text-[0.82rem]">
            <thead className="bg-[#F7F8FB] text-[0.74rem] font-bold text-brand-slate">
              <tr>
                {["N°", "N° oficio", "Fec. oficio", "Fecha solicitada", "Fecha generada", "Apellidos", "Nombres", "DNI", "Mail", "Int", "SPIJ", "SIJ", "Otro", "Obs.", ""].map((t, k) => (
                  <th key={k} className="whitespace-nowrap px-2 py-2 text-left">{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {valor.filas.map((f, i) => {
                const e = (c: string) => err(errores, `filas.${i}.${c}`)
                const inp = (k: keyof Fila, tipo = "text", w = "w-28") => (
                  <Input type={tipo} className={`h-8 ${w} px-2 text-[0.82rem]`} value={String(f[k] ?? "")} readOnly={soloLectura}
                    aria-invalid={!!e(k) || undefined} title={e(k)} onChange={(ev) => setFila(i, { [k]: k === "dni" ? ev.target.value.replace(/\D/g, "") : ev.target.value })} />
                )
                return (
                  <tr key={i} className="border-t border-[#EEF0F4]">
                    <td className="px-2 py-1.5 text-brand-slate">{i + 1}</td>
                    <td className="px-1">{inp("nOficio", "text", "w-24")}</td>
                    <td className="px-1">{inp("fecOficio", "date", "w-34")}</td>
                    <td className="px-1">{inp("fechaSolicitada", "date", "w-34")}</td>
                    <td className="px-1">{inp("fechaGenerada", "date", "w-34")}</td>
                    <td className="px-1">{inp("apellidos")}</td>
                    <td className="px-1">{inp("nombres")}</td>
                    <td className="px-1">{inp("dni", "text", "w-24")}</td>
                    <td className="px-2 text-center">{chk(i, "mail")}</td>
                    <td className="px-2 text-center">{chk(i, "int")}</td>
                    <td className="px-2 text-center">{chk(i, "spij")}</td>
                    <td className="px-2 text-center">{chk(i, "sij")}</td>
                    <td className="px-1">{inp("otro", "text", "w-20")}</td>
                    <td className="px-1">{inp("obs", "text", "w-40")}</td>
                    <td className="px-1">
                      {!soloLectura && (
                        <Button type="button" size="icon-sm" variant="ghost" aria-label={`Quitar fila ${i + 1}`} className="text-brand-red"
                          onClick={() => set({ filas: valor.filas.filter((_, k) => k !== i) })}><Trash2Icon /></Button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {!soloLectura && (
          <Button type="button" variant="outline" className="w-fit gap-1.5" onClick={() => set({ filas: [...valor.filas, filaVacia()] })}>
            <PlusIcon className="h-4 w-4" />Agregar fila
          </Button>
        )}
        {err(errores, "filas") && <p className="text-xs text-destructive">{err(errores, "filas")}</p>}
      </Seccion>
    </div>
  )
}

function Documento({ valor }: PropsDocumento<Datos>) {
  const minimo = 6
  const filas = [...valor.filas, ...Array.from({ length: Math.max(0, minimo - valor.filas.length) }, filaVacia)]
  const c = { ...celda, fontSize: "8pt", height: 22 }
  const h = { ...celdaCabecera, fontSize: "8pt" }
  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo Nº2" titulo="Formato de seguimiento de cuentas" />
      {(valor.desde || valor.hasta) && (
        <p style={{ textAlign: "center", fontSize: "8pt", marginTop: -8, marginBottom: 8 }}>
          Periodo: {formatearFecha(valor.desde) || "—"} al {formatearFecha(valor.hasta) || "—"}
        </p>
      )}
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            {["N.°", "N.° Oficio", "Fec. Oficio", "Fecha Solicitada", "Fecha Generada", "Apellidos", "Nombres", "DNI"].map((t) => <th key={t} style={h} rowSpan={2}>{t}</th>)}
            <th style={h} colSpan={6}>Accesos</th>
          </tr>
          <tr>{["Mail", "Int", "SPIJ", "SIJ", "", "Obs."].map((t, k) => <th key={k} style={h}>{t}</th>)}</tr>
        </thead>
        <tbody>
          {filas.map((f, i) => {
            const vacia = !f.apellidos && !f.dni
            return (
              <tr key={i}>
                <td style={c}>{vacia ? "" : i + 1}</td>
                <td style={c}>{f.nOficio}</td>
                <td style={c}>{formatearFecha(f.fecOficio)}</td>
                <td style={c}>{formatearFecha(f.fechaSolicitada)}</td>
                <td style={c}>{formatearFecha(f.fechaGenerada)}</td>
                <td style={c}>{f.apellidos}</td>
                <td style={c}>{f.nombres}</td>
                <td style={c}>{f.dni}</td>
                {(["mail", "int", "spij", "sij"] as const).map((k) => (
                  <td key={k} style={{ ...c, textAlign: "center" }}>{vacia ? "" : <Casilla marcada={f[k]} size={11} />}</td>
                ))}
                <td style={c}>{f.otro}</td>
                <td style={c}>{f.obs}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 60, fontSize: "9pt" }}>
        <tbody>
          <tr>
            <td style={{ ...celda, width: "46%", fontWeight: 700, lineHeight: 1.9, padding: "4px 8px" }}>
              TIPO<br />MAIL: Correo Electrónico<br />INT: Internet<br />SPIJ: Sistema Peruano de Información Jurídica<br />SIJ: Sistema Integrado Judicial
            </td>
            <td style={{ ...celda, verticalAlign: "bottom", textAlign: "center", fontWeight: 700, padding: "50px 12px 8px" }}>
              <div style={{ borderTop: "1px solid #000", paddingTop: 4 }}>V°B° COORDINADOR DE INFORMÁTICA DE LA<br />CORTE SUPERIOR DE JUSTICIA DEL SANTA</div>
            </td>
          </tr>
        </tbody>
      </table>

      <PieOficial meta={formato.meta} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-01-F01",
    revision: "02",
    nombre: "Formato de seguimiento de cuentas",
    anexo: "Anexo 2",
    momentoSugerido: "INTERNO",
    firmas: [{ rol: "RESPONSABLE", etiqueta: "VºB° Coordinador de Informática" }],
    cabecera: { ...CABECERA_P_SIS_01, pagina: "7 de 12" },
    pie: "P-SIS-01-F01. Rev. 02",
  },
  schema,
  valoresIniciales: (ctx) => {
    const hoy = ctx.fecha
    const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
    return { desde: hoyISO(inicioMes), hasta: hoyISO(hoy), filas: [filaVacia()] }
  },
  Formulario,
  Documento,
})

export default formato
