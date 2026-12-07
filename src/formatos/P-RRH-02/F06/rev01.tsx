import { z } from "zod"
import type { CSSProperties } from "react"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { HojaA4 } from "../../base/documento"
import { Opciones, Seccion, Texto } from "../../base/campos"
import { err, hoyISO, nombreCompleto } from "../../base/util"

/**
 * P-RRHH-02 · Anexo 06 · Modelo de Certificado de capacitación (Poder Judicial)
 * Lo emite RR.HH. / responsable del área de capacitación al finalizar la capacitación (actividad 8.16).
 * Campos 1-14 del modelo: encabezado, cuerpo (otorgado a, acción, fecha, horas, organizador,
 * nota, emisión) y colofón (firma con Firma PJ y código de registro).
 */

type Condicion = "aprobado" | "participado"
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre"]
const fechaLarga = (iso?: string) => {
  if (!iso) return ""
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number)
  return a && m && d ? `${d} de ${MESES[m - 1]} de ${a}` : iso
}

const schema = z
  .object({
    otorgadoA: z.string().trim().min(3, "Indica a quién se otorga."),
    condicion: z.enum(["aprobado", "participado"]),
    tipoAccion: z.string().trim().min(2, "Indica el tipo (curso, taller, capacitación…)."),
    accion: z.string().trim().min(3, "Indica el nombre de la acción de formación."),
    modalidad: z.string().trim().min(2, "Indica la modalidad."),
    fechaInicio: z.string().min(1, "Indica la fecha de ejecución."),
    fechaFin: z.string(),
    horas: z.string().trim().regex(/^\d{1,3}$/, "Indica las horas académicas."),
    organizador: z.string().trim().min(3, "Indica la unidad organizadora."),
    nota: z.string().max(10),
    lugarEmision: z.string().trim().min(2, "Indica el lugar de emisión."),
    fechaEmision: z.string().min(1, "Indica la fecha de emisión."),
    firmanteNombre: z.string().trim().min(3, "Indica quién firma."),
    firmanteCargo: z.string().max(120),
    firmanteUnidad: z.string().max(150),
    codigoRegistro: z.string().max(40),
  })
  .refine((v) => !v.fechaFin || v.fechaFin >= v.fechaInicio, { message: "La fecha final no puede ser anterior a la inicial.", path: ["fechaFin"] })

type Datos = z.infer<typeof schema>

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  const T = (etiqueta: string, clave: keyof Datos, extra: { tipo?: "text" | "date"; max?: number; placeholder?: string; numeros?: boolean } = {}) => (
    <Texto etiqueta={etiqueta} valor={valor[clave] as string} tipo={extra.tipo} maxLength={extra.max ?? 200} placeholder={extra.placeholder}
      soloLectura={soloLectura} error={err(errores, clave)}
      onChange={(v) => set({ [clave]: extra.numeros ? v.replace(/\D/g, "") : v } as Partial<Datos>)} />
  )
  return (
    <div className="grid gap-4">
      <Seccion titulo="Otorgado a">
        {T("Nombre de la persona *", "otorgadoA")}
        <Opciones<Condicion> etiqueta="Condición" soloLectura={soloLectura}
          opciones={[{ valor: "aprobado", etiqueta: "Aprobó" }, { valor: "participado", etiqueta: "Participó como asistente" }]}
          valor={valor.condicion} onChange={(v) => set({ condicion: v })} />
      </Seccion>
      <Seccion titulo="Acción de formación">
        <div className="grid gap-4 md:grid-cols-3">
          {T("Tipo *", "tipoAccion", { placeholder: "Curso, taller, capacitación…" })}
          <div className="md:col-span-2">{T("Nombre de la acción de formación *", "accion")}</div>
          {T("Modalidad *", "modalidad", { placeholder: "Virtual, presencial…" })}
          {T("Fecha de inicio *", "fechaInicio", { tipo: "date" })}
          {T("Fecha de fin (si es un periodo)", "fechaFin", { tipo: "date" })}
          {T("Horas académicas *", "horas", { max: 3, numeros: true })}
          <div className="md:col-span-2">{T("Unidad(es) organizadora(s) *", "organizador")}</div>
          {T("Nota (si corresponde)", "nota", { max: 10 })}
        </div>
      </Seccion>
      <Seccion titulo="Emisión y firma" descripcion="Firma digitalmente con Firma PJ quien emite el certificado.">
        <div className="grid gap-4 md:grid-cols-3">
          {T("Lugar de emisión *", "lugarEmision")}
          {T("Fecha de emisión *", "fechaEmision", { tipo: "date" })}
          {T("Código de registro", "codigoRegistro", { max: 40 })}
          {T("Nombre de quien firma *", "firmanteNombre")}
          {T("Cargo", "firmanteCargo")}
          {T("Unidad de organización", "firmanteUnidad")}
        </div>
      </Seccion>
    </div>
  )
}

const rojo = "#9f1d20"
const franja = (estilo: CSSProperties): CSSProperties => ({ position: "absolute", width: "60mm", height: "14mm", transform: "rotate(-35deg)", ...estilo })

function Documento({ valor }: PropsDocumento<Datos>) {
  const periodo = valor.fechaFin && valor.fechaFin !== valor.fechaInicio
    ? `del ${fechaLarga(valor.fechaInicio)} al ${fechaLarga(valor.fechaFin)}`
    : `el ${fechaLarga(valor.fechaInicio)}`
  return (
    <HojaA4 orientacion="horizontal" className="relative overflow-hidden" >
      {/* Franjas diagonales del modelo */}
      <div style={franja({ top: "-3mm", left: "-14mm", background: rojo })} />
      <div style={franja({ top: "9mm", left: "-22mm", background: "#8a8a8a", height: "6mm" })} />
      <div style={franja({ bottom: "-3mm", right: "-14mm", background: rojo })} />
      <div style={franja({ bottom: "9mm", right: "-22mm", background: "#8a8a8a", height: "6mm" })} />

      <div style={{ position: "relative", display: "flex", flexDirection: "column", flex: 1, padding: "4mm 18mm 0" }}>
        {/* Encabezado: símbolo del Poder Judicial (campo 2) */}
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <img src="/formatos/logo-pj.png" alt="Poder Judicial del Perú" style={{ height: "17mm" }} />
        </div>

        {/* Cuerpo */}
        <div style={{ textAlign: "center", marginTop: "2mm" }}>
          <p style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: "34pt", color: "#333" }}>Certificado</p>
          <p style={{ fontSize: "11pt", color: "#555", marginTop: "1mm" }}>Otorgado a:</p>
          <p style={{ fontSize: "19pt", fontWeight: 800, letterSpacing: ".04em", marginTop: "3mm", textTransform: "uppercase" }}>{valor.otorgadoA}</p>
        </div>
        <p style={{ fontSize: "10.5pt", textAlign: "justify", lineHeight: 1.55, margin: "6mm 6mm 0" }}>
          Por haber {valor.condicion === "aprobado" ? "aprobado" : "participado en calidad de asistente en"} el {valor.tipoAccion}{" "}
          <strong>{valor.accion}</strong>, realizado en la modalidad {valor.modalidad.toLowerCase()} {periodo}, con una duración de{" "}
          <u>{valor.horas} hora{valor.horas === "1" ? "" : "s"} académica{valor.horas === "1" ? "" : "s"}</u>, organizado por <u>{valor.organizador}</u>.
        </p>
        {valor.nota && <p style={{ fontSize: "10pt", margin: "4mm 6mm 0" }}>Nota: {valor.nota}</p>}
        <p style={{ fontSize: "10pt", textAlign: "right", margin: "6mm 6mm 0" }}>{valor.lugarEmision}, {fechaLarga(valor.fechaEmision)}</p>

        {/* Colofón: firma (campo 12) y código de registro (campo 14) */}
        <div style={{ marginTop: "auto", display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "end", paddingBottom: "10mm" }}>
          <div style={{ fontSize: "8.5pt" }}>
            {valor.codigoRegistro && (<><p style={{ fontWeight: 700 }}>Código de Registro</p><p style={{ fontFamily: "Consolas, monospace" }}>{valor.codigoRegistro}</p></>)}
          </div>
          <div style={{ textAlign: "center", fontSize: "9pt", minWidth: "70mm" }}>
            <div style={{ borderTop: "1px solid #000", paddingTop: "1.5mm" }}>
              <p style={{ fontWeight: 700 }}>{valor.firmanteNombre}</p>
              {valor.firmanteCargo && <p>{valor.firmanteCargo}</p>}
              {valor.firmanteUnidad && <p>{valor.firmanteUnidad}</p>}
            </div>
          </div>
          <div />
        </div>
      </div>
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-RRH-02-F06",
    revision: "01",
    nombre: "Certificado de capacitación",
    anexo: "Anexo 6",
    momentoSugerido: "INTERNO",
    orientacion: "horizontal",
    firmas: [{ rol: "RESPONSABLE", etiqueta: "Emite el certificado" }],
    cabecera: {
      titulo: "INDUCCIÓN Y CAPACITACIÓN DEL PERSONAL QUE INTEGRAN EL SISTEMA DE GESTIÓN DE CALIDAD DE LA CORTE SUPERIOR DE JUSTICIA DEL SANTA",
      codigoProcedimiento: "P-RRH-02",
      version: "01",
      pagina: "13 de 13",
    },
  },
  schema,
  valoresIniciales: (ctx) => ({
    otorgadoA: nombreCompleto(ctx.usuario).replace(/^(.*), (.*)$/, "$2 $1"),
    condicion: "participado",
    tipoAccion: "Capacitación",
    accion: "",
    modalidad: "Virtual",
    fechaInicio: hoyISO(ctx.fecha),
    fechaFin: "",
    horas: "1",
    organizador: "",
    nota: "",
    lugarEmision: "Chimbote",
    fechaEmision: hoyISO(ctx.fecha),
    firmanteNombre: "",
    firmanteCargo: "",
    firmanteUnidad: "",
    codigoRegistro: "",
  }),
  Formulario,
  Documento,
  resumen: (v) => ({ asunto: `Certificado: ${v.accion} — ${v.otorgadoA}`.slice(0, 250) }),
})

export default formato
