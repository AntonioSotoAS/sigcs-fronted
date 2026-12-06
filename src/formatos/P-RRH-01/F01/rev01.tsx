import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, Casilla, HojaA4, Linea, PieOficial, TituloAnexo } from "../../base/documento"
import { Opciones, Seccion, Texto, TextoLargo } from "../../base/campos"
import { celda, err, formatearFecha, nombreCompleto } from "../../base/util"
import { CABECERA_P_RRH_01, LEYENDA_SGC } from "../comun"

/**
 * P-RRHH-01 · Anexo 2 · Hoja de Requerimiento de Personal (P-RRH-01-F1)
 * La llena el área que necesita personal. Firman el responsable del área
 * operativa y el jefe de unidad / GAD / Presidente de la CSJSA.
 */

type Contratacion = "DL728" | "DL1057"
type Sexo = "F" | "M" | ""
type Aprueba = "SI" | "NO" | ""
type Estado = "CONCLUIDO" | "PARCIAL" | "CANCELADO" | ""

const schema = z.object({
  numero: z.string().max(20),
  solicitadoPor: z.string().trim().min(3, "Indica quién solicita."),
  cargo: z.string().trim().min(2, "Indica el cargo."),
  numeroPersonas: z.string().trim().regex(/^[1-9]\d{0,2}$/, "Indica cuántas personas se requieren."),
  tipoContratacion: z.enum(["DL728", "DL1057"], { message: "Elige el tipo de contratación." }),
  edadPromedio: z.string().max(10),
  sexo: z.enum(["F", "M", ""]),
  nombrePuesto: z.string().trim().min(2, "Indica el nombre del puesto."),
  aprueba: z.enum(["SI", "NO", ""]),
  fechaControl: z.string(),
  observacionesControl: z.string().max(500),
  estado: z.enum(["CONCLUIDO", "PARCIAL", "CANCELADO", ""]),
  observacionesEstado: z.string().max(500),
})

type Datos = z.infer<typeof schema>

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  return (
    <div className="grid gap-4">
      <Seccion titulo="I. Datos del requerimiento">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Solicitado por *" valor={valor.solicitadoPor} soloLectura={soloLectura}
            error={err(errores, "solicitadoPor")} onChange={(v) => set({ solicitadoPor: v })} />
          <Texto etiqueta="Cargo *" valor={valor.cargo} soloLectura={soloLectura}
            error={err(errores, "cargo")} onChange={(v) => set({ cargo: v })} />
          <Texto etiqueta="Nº de personas requeridas *" valor={valor.numeroPersonas} soloLectura={soloLectura} maxLength={3}
            error={err(errores, "numeroPersonas")} onChange={(v) => set({ numeroPersonas: v.replace(/\D/g, "") })} />
          <Texto etiqueta="Nº (correlativo)" valor={valor.numero} soloLectura={soloLectura} maxLength={20} onChange={(v) => set({ numero: v })} />
        </div>
        <Opciones<Contratacion> etiqueta="Tipo de contratación del personal *" soloLectura={soloLectura}
          opciones={[{ valor: "DL728", etiqueta: "D.L. 728" }, { valor: "DL1057", etiqueta: "D.L. 1057 (CAS)" }]}
          valor={valor.tipoContratacion} error={err(errores, "tipoContratacion")} onChange={(v) => set({ tipoContratacion: v })} />
      </Seccion>

      <Seccion titulo="II. Perfil del postulante requerido" descripcion="Edad y sexo son opcionales para la evaluación del personal.">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Nombre del puesto *" valor={valor.nombrePuesto} soloLectura={soloLectura}
            error={err(errores, "nombrePuesto")} onChange={(v) => set({ nombrePuesto: v })} />
          <Texto etiqueta="Edad promedio (años)" valor={valor.edadPromedio} soloLectura={soloLectura} maxLength={10}
            onChange={(v) => set({ edadPromedio: v })} />
        </div>
        <Opciones<Sexo> etiqueta="Sexo" soloLectura={soloLectura}
          opciones={[{ valor: "F", etiqueta: "Femenino" }, { valor: "M", etiqueta: "Masculino" }, { valor: "", etiqueta: "Indistinto" }]}
          valor={valor.sexo} onChange={(v) => set({ sexo: v })} />
      </Seccion>

      <Seccion titulo="III. Control de autorización del área solicitante" descripcion="Lo completa quien autoriza el requerimiento.">
        <div className="grid gap-4 md:grid-cols-2">
          <Opciones<Aprueba> etiqueta="¿Aprueba?" soloLectura={soloLectura}
            opciones={[{ valor: "SI", etiqueta: "Sí" }, { valor: "NO", etiqueta: "No" }]}
            valor={valor.aprueba} onChange={(v) => set({ aprueba: v })} />
          <Texto etiqueta="Fecha de control" tipo="date" valor={valor.fechaControl} soloLectura={soloLectura}
            onChange={(v) => set({ fechaControl: v })} />
        </div>
        <TextoLargo etiqueta="Observaciones" valor={valor.observacionesControl} soloLectura={soloLectura} filas={2}
          onChange={(v) => set({ observacionesControl: v })} />
      </Seccion>

      <Seccion titulo="IV. Estado del requerimiento" descripcion="Lo completa Recursos Humanos al atenderlo.">
        <Opciones<Estado> etiqueta="Estado" soloLectura={soloLectura}
          opciones={[{ valor: "CONCLUIDO", etiqueta: "Concluido" }, { valor: "PARCIAL", etiqueta: "Parcialmente atendido" }, { valor: "CANCELADO", etiqueta: "Cancelado" }]}
          valor={valor.estado} onChange={(v) => set({ estado: v })} />
        <TextoLargo etiqueta="Observaciones" valor={valor.observacionesEstado} soloLectura={soloLectura} filas={2}
          onChange={(v) => set({ observacionesEstado: v })} />
      </Seccion>
    </div>
  )
}

function Documento({ valor }: PropsDocumento<Datos>) {
  const caja = { border: "1px solid #000", minHeight: 20, padding: "2px 6px", flex: 1 } as const
  const fila = (etiqueta: string, dato: string, ancho = 320) => (
    <div style={{ display: "flex", alignItems: "center", gap: 6, margin: "10px 0" }}>
      <span>{etiqueta}</span>
      <span style={{ ...caja, maxWidth: ancho }}>{dato}</span>
    </div>
  )
  const paren = (m: boolean) => <span style={{ fontWeight: 700 }}>( {m ? "X" : " "} )</span>
  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 2" titulo="Hoja de requerimiento de personal" />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
        <p style={{ fontWeight: 700, fontSize: "11pt" }}>I.&nbsp;&nbsp;&nbsp;DATOS DEL REQUERIMIENTO:</p>
        <span style={{ border: "1px solid #000", padding: "4px 8px", minWidth: 180 }}>Nº: {valor.numero}</span>
      </div>
      {fila("Solicitado por:", valor.solicitadoPor)}
      {fila("Cargo:", valor.cargo)}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>{fila("Nº de personas requeridas:", valor.numeroPersonas, 200)}</div>
      <div style={{ display: "grid", gridTemplateColumns: "150px 30px 1fr", rowGap: 4, margin: "8px 0 14px" }}>
        <span>Tipo de contratación</span><Casilla marcada={valor.tipoContratacion === "DL728"} size={13} /><span>D.L 728</span>
        <span>Del personal:</span><Casilla marcada={valor.tipoContratacion === "DL1057"} size={13} /><span>D.L 1057</span>
      </div>

      <p style={{ fontWeight: 700 }}>II.&nbsp;&nbsp;&nbsp;PERFIL DEL POSTULANTE REQUERIDO</p>
      <table style={{ width: "75%", borderCollapse: "collapse", margin: "4px 0" }}>
        <tbody>
          <tr><td style={celda}>1. Edad Promedio (*):</td><td style={celda}>{valor.edadPromedio} Años</td></tr>
          <tr><td style={celda}>2. Sexo (*):</td><td style={celda}>F <Casilla marcada={valor.sexo === "F"} size={12} />&nbsp;&nbsp;&nbsp; M <Casilla marcada={valor.sexo === "M"} size={12} /></td></tr>
          <tr><td style={celda}>3. Nombre del Puesto:</td><td style={celda}>{valor.nombrePuesto}</td></tr>
        </tbody>
      </table>
      <p style={{ textAlign: "justify" }}>
        Nota: En el caso que la contratación sea bajo los alcances del D.L.728 y D.L. N° 1057, se procederá de acuerdo a la normativa vigente.
        (*) Los ítem 1 y 2 son requerimientos opcionales para evaluación de personal.
      </p>

      <p style={{ fontWeight: 700, marginTop: 8 }}>III.&nbsp;&nbsp;&nbsp;CONTROL DE AUTORIZACIÓN DEL AREA SOLICITANTE</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40, padding: "48px 30px 6px", textAlign: "center", fontSize: "8.5pt" }}>
        <div style={{ borderTop: "1px solid #000", paddingTop: 3 }}>Firma del Responsable del Área<br />Operativa/ AA/Jefatura/GAD</div>
        <div style={{ borderTop: "1px solid #000", paddingTop: 3 }}>Firma del Jefe de<br />Unidad/GAD/Presidente CSJSA</div>
      </div>
      <div style={{ display: "flex", gap: 30, alignItems: "center", margin: "8px 0" }}>
        <span>¿APRUEBA?</span><span>SI {paren(valor.aprueba === "SI")}</span><span>NO {paren(valor.aprueba === "NO")}</span>
        <span style={{ marginLeft: "auto" }}>Fecha de Control: <Linea minWidth={120}>{formatearFecha(valor.fechaControl)}</Linea></span>
      </div>
      {fila("Observaciones:", valor.observacionesControl, 420)}

      <p style={{ fontWeight: 700, marginTop: 6, borderBottom: "1px solid #000" }}>IV.&nbsp;&nbsp;&nbsp;ESTADO DEL REQUERIMIENTO</p>
      <table style={{ width: "85%", borderCollapse: "collapse", margin: "10px 0" }}>
        <tbody>
          <tr>
            <td style={celda}>Concluido {paren(valor.estado === "CONCLUIDO")}</td>
            <td style={celda}>Parcialmente atendido {paren(valor.estado === "PARCIAL")}</td>
            <td style={celda}>Cancelado {paren(valor.estado === "CANCELADO")}</td>
          </tr>
        </tbody>
      </table>
      {fila("Observaciones:", valor.observacionesEstado, 420)}

      <PieOficial meta={formato.meta} leyenda={LEYENDA_SGC} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-RRH-01-F01",
    revision: "01",
    nombre: "Hoja de requerimiento de personal",
    anexo: "Anexo 2",
    momentoSugerido: "REGISTRO",
    firmas: [
      { rol: "SOLICITANTE", etiqueta: "Responsable del área operativa / AA / Jefatura / GAD" },
      { rol: "RESPONSABLE", etiqueta: "Jefe de Unidad / GAD / Presidente CSJSA" },
    ],
    cabecera: { ...CABECERA_P_RRH_01, pagina: "09 de 11" },
    pie: "P-RRH-01-F1",
  },
  schema,
  valoresIniciales: (ctx) => ({
    numero: "",
    solicitadoPor: nombreCompleto(ctx.usuario),
    cargo: ctx.usuario?.cargo ?? "",
    numeroPersonas: "1",
    tipoContratacion: undefined as unknown as Datos["tipoContratacion"],
    edadPromedio: "",
    sexo: "",
    nombrePuesto: "",
    aprueba: "",
    fechaControl: "",
    observacionesControl: "",
    estado: "",
    observacionesEstado: "",
  }),
  Formulario,
  Documento,
  resumen: (v) => ({
    asunto: `Requerimiento de personal: ${v.nombrePuesto || "puesto"} (${v.numeroPersonas || "1"})`.slice(0, 250),
    descripcion: `Se requiere ${v.numeroPersonas || "1"} persona(s) para el puesto de ${v.nombrePuesto}, bajo el ${v.tipoContratacion === "DL728" ? "D.L. 728" : "D.L. 1057 (CAS)"}.`,
  }),
})

export default formato
