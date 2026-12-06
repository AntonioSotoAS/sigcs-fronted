import { z } from "zod"
import type { CSSProperties } from "react"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, HojaA4, PieOficial, TituloAnexo } from "../../base/documento"
import { Opciones, Seccion, TablaEditable, Texto, type ColumnaTabla } from "../../base/campos"
import { err, formatearFecha } from "../../base/util"
import { CABECERA_P_RRH_01, LEYENDA_SGC } from "../comun"

/**
 * P-RRHH-01 · Anexo 03 · Ficha de Ingreso del Personal (D.L. N°728 / D.L. N°1057-CAS) (P-RRH-01-F02)
 * Tiene dos partes: la del Poder Judicial (la completa Recursos Humanos)
 * y la del servidor (datos personales, familiares y contacto de emergencia).
 */

const PARENTESCO_DIRECTO = ["Cónyuge", "Conviviente", "Hijo", "Hija"] as const
const PARENTESCO_OTROS = ["Abuelo", "Abuela", "Padre", "Madre", "Hermano", "Hermana", "Nieto", "Nieta", "Primo hermano", "Prima hermana", "Tío", "Tía"] as const
const SEXOS = ["M", "F"] as const
const VIVE = ["Sí", "No"] as const

const familiarDirecto = z.object({
  parentesco: z.string(), apellidosNombres: z.string(), fechaNacimiento: z.string(), documento: z.string(), sexo: z.string(), vive: z.string(),
})
const familiarOtro = z.object({ parentesco: z.string(), apellidosNombres: z.string(), sexo: z.string(), vive: z.string() })

type Si = "SI" | "NO" | ""

const schema = z.object({
  // Para ser llenado por el Poder Judicial
  entidad: z.string().max(150),
  unidadOrganizacion: z.string().max(150),
  puesto: z.string().max(150),
  tipoIngreso: z.string().max(100),
  rucEntidad: z.string().max(20),
  regimenLaboral: z.string().max(60),
  remuneracion: z.string().max(30),
  fechaInicio: z.string(),
  // Datos personales del servidor
  apellidoPaterno: z.string().trim().min(2, "Indica el apellido paterno."),
  apellidoMaterno: z.string().max(80),
  nombres: z.string().trim().min(2, "Indica los nombres."),
  genero: z.string().max(20),
  estadoCivil: z.string().max(30),
  edad: z.string().max(3),
  nacionalidad: z.string().max(50),
  lugarNacimiento: z.string().max(100),
  fechaNacimiento: z.string(),
  tipoDocumento: z.string().max(30),
  numeroDocumento: z.string().trim().min(8, "Indica el número de documento."),
  rucPersonal: z.string().max(20),
  lenguaMaterna: z.string().max(50),
  autoidentificacion: z.string().max(60),
  discapacidad: z.enum(["SI", "NO", ""]),
  carnetDiscapacidad: z.string().max(30),
  detalleDiscapacidad: z.string().max(200),
  direccion: z.string().max(200),
  referencia: z.string().max(200),
  tipoVivienda: z.string().max(50),
  distrito: z.string().max(60),
  provincia: z.string().max(60),
  departamento: z.string().max(60),
  telefonoCasa: z.string().max(20),
  celular: z.string().max(20),
  email: z.string().max(120),
  // Datos familiares
  familiaresDirectos: z.array(familiarDirecto).max(10),
  otrosFamiliares: z.array(familiarOtro).max(30),
  // Emergencia
  contactoEmergencia: z.string().max(150),
  telefonoEmergencia: z.string().max(20),
})

type Datos = z.infer<typeof schema>
type Directo = z.infer<typeof familiarDirecto>
type Otro = z.infer<typeof familiarOtro>

const COL_DIRECTOS: ColumnaTabla<Directo>[] = [
  { clave: "parentesco", etiqueta: "Parentesco", sugerencias: PARENTESCO_DIRECTO, ancho: 110 },
  { clave: "apellidosNombres", etiqueta: "Apellidos y nombres", ancho: 200 },
  { clave: "fechaNacimiento", etiqueta: "Fecha de nacimiento", tipo: "date", ancho: 140 },
  { clave: "documento", etiqueta: "Nº de documento", ancho: 110 },
  { clave: "sexo", etiqueta: "Sexo", sugerencias: SEXOS, ancho: 60 },
  { clave: "vive", etiqueta: "Vive", sugerencias: VIVE, ancho: 60 },
]
const COL_OTROS: ColumnaTabla<Otro>[] = [
  { clave: "parentesco", etiqueta: "Parentesco", sugerencias: PARENTESCO_OTROS, ancho: 130 },
  { clave: "apellidosNombres", etiqueta: "Apellidos y nombres", ancho: 240 },
  { clave: "sexo", etiqueta: "Sexo", sugerencias: SEXOS, ancho: 60 },
  { clave: "vive", etiqueta: "Vive", sugerencias: VIVE, ancho: 60 },
]

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  const T = (etiqueta: string, clave: keyof Datos, extra: { tipo?: "text" | "date" | "email"; max?: number; soloNumeros?: boolean } = {}) => (
    <Texto etiqueta={etiqueta} valor={valor[clave] as string} soloLectura={soloLectura} tipo={extra.tipo} maxLength={extra.max ?? 150}
      error={err(errores, clave)} onChange={(v) => set({ [clave]: extra.soloNumeros ? v.replace(/\D/g, "") : v } as Partial<Datos>)} />
  )
  return (
    <div className="grid gap-4">
      <Seccion titulo="Para ser llenado por el Poder Judicial" descripcion="Lo completa Recursos Humanos.">
        <div className="grid gap-4 md:grid-cols-2">
          {T("Entidad tipo B u órgano", "entidad")}
          {T("Unidad de organización", "unidadOrganizacion")}
          {T("Puesto", "puesto")}
          {T("Tipo de ingreso", "tipoIngreso")}
          {T("Nº de RUC", "rucEntidad", { max: 11, soloNumeros: true })}
          {T("Régimen laboral", "regimenLaboral")}
          {T("Remuneración (S/)", "remuneracion", { max: 30 })}
          {T("Fecha de inicio", "fechaInicio", { tipo: "date" })}
        </div>
      </Seccion>

      <Seccion titulo="Datos personales" descripcion="Para ser llenado por el servidor.">
        <div className="grid gap-4 md:grid-cols-3">
          {T("Apellido paterno *", "apellidoPaterno")}
          {T("Apellido materno", "apellidoMaterno")}
          {T("Nombres *", "nombres")}
          {T("Género", "genero")}
          {T("Estado civil", "estadoCivil")}
          {T("Edad", "edad", { max: 3, soloNumeros: true })}
          {T("Nacionalidad", "nacionalidad")}
          {T("Lugar de nacimiento", "lugarNacimiento")}
          {T("Fecha de nacimiento", "fechaNacimiento", { tipo: "date" })}
          {T("Documento de identidad", "tipoDocumento")}
          {T("Nº de documento *", "numeroDocumento", { max: 12 })}
          {T("Nº de RUC", "rucPersonal", { max: 11, soloNumeros: true })}
          {T("Lengua materna", "lenguaMaterna")}
          {T("Autoidentificación étnico-cultural", "autoidentificacion")}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Opciones<Si> etiqueta="¿Presenta discapacidad?" soloLectura={soloLectura}
            opciones={[{ valor: "SI", etiqueta: "Sí" }, { valor: "NO", etiqueta: "No" }]}
            valor={valor.discapacidad} onChange={(v) => set({ discapacidad: v })} />
          {valor.discapacidad === "SI" && T("Nº de carné de discapacidad", "carnetDiscapacidad")}
          {valor.discapacidad === "SI" && T("Detalle de la discapacidad", "detalleDiscapacidad")}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {T("Dirección domiciliaria", "direccion", { max: 200 })}
          {T("Referencia", "referencia", { max: 200 })}
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {T("Tipo de vivienda", "tipoVivienda")}
          {T("Distrito", "distrito")}
          {T("Provincia", "provincia")}
          {T("Departamento", "departamento")}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {T("Teléfono de casa", "telefonoCasa", { max: 20 })}
          {T("Teléfono celular", "celular", { max: 20 })}
          {T("E-mail", "email", { tipo: "email", max: 120 })}
        </div>
      </Seccion>

      <Seccion titulo="Datos familiares" descripcion="Cónyuge o conviviente e hijos. Adjunta copia simple de sus documentos de identidad y del documento que acredite el matrimonio o la unión de hecho.">
        <TablaEditable prefijo="familiaresDirectos" columnas={COL_DIRECTOS} filas={valor.familiaresDirectos} errores={errores} soloLectura={soloLectura}
          max={10} textoAgregar="Agregar familiar" onChange={(familiaresDirectos) => set({ familiaresDirectos })}
          nueva={() => ({ parentesco: "", apellidosNombres: "", fechaNacimiento: "", documento: "", sexo: "", vive: "" })} />
      </Seccion>

      <Seccion titulo="Otros familiares" descripcion="Abuelos, padres, hermanos, nietos, primos hermanos y tíos.">
        <TablaEditable prefijo="otrosFamiliares" columnas={COL_OTROS} filas={valor.otrosFamiliares} errores={errores} soloLectura={soloLectura}
          max={30} textoAgregar="Agregar familiar" onChange={(otrosFamiliares) => set({ otrosFamiliares })}
          nueva={() => ({ parentesco: "", apellidosNombres: "", sexo: "", vive: "" })} />
      </Seccion>

      <Seccion titulo="Teléfonos de emergencia">
        <div className="grid gap-4 md:grid-cols-2">
          {T("Persona a contactar en caso de emergencia", "contactoEmergencia")}
          {T("Teléfono de emergencia", "telefonoEmergencia", { max: 20 })}
        </div>
      </Seccion>
    </div>
  )
}

const b = "1px solid #000"
const et: CSSProperties = { border: b, padding: "1px 4px", fontWeight: 700, fontSize: "7pt", textAlign: "center", background: "#f2f2f2" }
const va: CSSProperties = { border: b, padding: "1px 4px", fontSize: "7.5pt", textAlign: "center", minHeight: 14 }
const banda: CSSProperties = { border: b, background: "#d9d9d9", fontWeight: 800, fontSize: "7.5pt", padding: "1px 6px", textTransform: "uppercase" }
const subt: CSSProperties = { textAlign: "center", fontWeight: 800, fontSize: "8.5pt", textDecoration: "underline", margin: "4px 0 2px" }

/** Fila de celdas etiqueta/valor (como los recuadros de la ficha). */
function Celdas({ items }: { items: { e: string; v?: string; span?: number }[] }) {
  const total = items.reduce((s, i) => s + (i.span ?? 1), 0)
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${total}, 1fr)`, gap: 4, marginBottom: 4 }}>
      {items.map((i) => (
        <div key={i.e} style={{ gridColumn: `span ${i.span ?? 1}` }}>
          <div style={et}>{i.e}</div>
          <div style={{ ...va, borderTop: 0 }}>{i.v || " "}</div>
        </div>
      ))}
    </div>
  )
}

function Documento({ valor }: PropsDocumento<Datos>) {
  const pj = (e: string, v: string) => (
    <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", fontSize: "7pt", marginBottom: 2 }}>
      <span style={{ ...et, textAlign: "left" }}>{e}</span><span style={{ border: b, borderLeft: 0, padding: "1px 4px" }}>{v || " "}</span>
    </div>
  )
  const directos = [...valor.familiaresDirectos]
  while (directos.length < 7) directos.push({ parentesco: "", apellidosNombres: "", fechaNacimiento: "", documento: "", sexo: "", vive: "" })
  const otros = [...valor.otrosFamiliares]
  while (otros.length < 12) otros.push({ parentesco: "", apellidosNombres: "", sexo: "", vive: "" })
  const th: CSSProperties = { ...et, fontSize: "7pt" }
  const td: CSSProperties = { border: b, padding: "0 4px", fontSize: "7pt", height: 13 }

  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 03" titulo="Ficha de ingreso del personal (D.L. N°728/ D.L. N°1057-CAS)" />
      <div style={{ border: b, textAlign: "center", fontSize: "11pt", padding: "3px 0", marginBottom: 6 }}>FICHA DE INGRESO DEL PERSONAL</div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 90px", gap: 6 }}>
        <div>
          <div style={{ ...banda, marginBottom: 3 }}>Para ser llenado por el Poder Judicial:</div>
          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 6 }}>
            <div>
              {pj("Entidad tipo B u Órgano", valor.entidad)}
              {pj("Unidad de organización", valor.unidadOrganizacion)}
              {pj("Puesto", valor.puesto)}
              {pj("Tipo de ingreso", valor.tipoIngreso)}
            </div>
            <div>
              {pj("Nro de RUC", valor.rucEntidad)}
              {pj("Régimen Laboral", valor.regimenLaboral)}
              {pj("Remuneración", valor.remuneracion ? `S/. ${valor.remuneracion}` : "")}
              {pj("Fecha de Inicio", formatearFecha(valor.fechaInicio))}
            </div>
          </div>
        </div>
        <div style={{ border: b, display: "grid", placeItems: "center", fontSize: "7pt", fontWeight: 700 }}>FOTO</div>
      </div>

      <div style={{ ...banda, margin: "6px 0 2px" }}>Para ser llenado por el servidor:</div>
      <p style={subt}>DATOS PERSONALES</p>
      <Celdas items={[
        { e: "Apellido Paterno", v: valor.apellidoPaterno, span: 2 }, { e: "Apellido Materno", v: valor.apellidoMaterno, span: 2 },
        { e: "Nombres", v: valor.nombres, span: 2 }, { e: "Género", v: valor.genero }, { e: "Estado civil", v: valor.estadoCivil }, { e: "Edad", v: valor.edad },
      ]} />
      <Celdas items={[
        { e: "Nacionalidad", v: valor.nacionalidad, span: 2 }, { e: "Lugar de Nacimiento", v: valor.lugarNacimiento }, { e: "Fecha Nacimiento", v: formatearFecha(valor.fechaNacimiento) },
        { e: "Documento de identidad", v: valor.tipoDocumento }, { e: "Nro de documento de identidad", v: valor.numeroDocumento }, { e: "Nro de RUC", v: valor.rucPersonal },
      ]} />
      <Celdas items={[
        { e: "Lengua materna", v: valor.lenguaMaterna, span: 2 }, { e: "Autoidentificación étnico-cultural", v: valor.autoidentificacion },
        { e: "Presenta discapacidad", v: valor.discapacidad === "SI" ? "Sí" : valor.discapacidad === "NO" ? "No" : "" },
        { e: "Nro de carnet de discapacidad", v: valor.carnetDiscapacidad }, { e: "Detalle de la discapacidad", v: valor.detalleDiscapacidad, span: 2 },
      ]} />
      <Celdas items={[{ e: "Dirección Domiciliaria", v: valor.direccion, span: 3 }, { e: "Referencia", v: valor.referencia, span: 2 }]} />
      <Celdas items={[{ e: "Tipo de vivienda", v: valor.tipoVivienda }, { e: "Distrito", v: valor.distrito }, { e: "Provincia", v: valor.provincia }, { e: "Departamento", v: valor.departamento }]} />
      <Celdas items={[{ e: "Teléfono de casa", v: valor.telefonoCasa }, { e: "Teléfono celular", v: valor.celular }, { e: "E-mail", v: valor.email, span: 2 }]} />

      <p style={subt}>DATOS FAMILIARES</p>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={{ ...th, width: "14%" }}>Parentesco</th><th style={th}>Apellidos y Nombres</th><th style={{ ...th, width: "11%" }}>Fecha de nacimiento</th>
            <th style={{ ...th, width: "16%" }}>Nro de Documento de identidad (ID)</th><th style={{ ...th, width: "7%" }}>Sexo</th><th style={{ ...th, width: "6%" }}>Vive</th>
          </tr>
        </thead>
        <tbody>
          {directos.map((f, i) => (
            <tr key={i}><td style={td}>{f.parentesco}</td><td style={td}>{f.apellidosNombres}</td><td style={td}>{formatearFecha(f.fechaNacimiento)}</td><td style={td}>{f.documento}</td><td style={td}>{f.sexo}</td><td style={td}>{f.vive}</td></tr>
          ))}
        </tbody>
      </table>
      <p style={{ fontSize: "6.5pt", margin: "2px 0" }}>
        * Adjuntar copia simple de documento de identidad y copia simple del documento que acredite el matrimonio, la unión de hecho, o la convivencia, expedida por la autoridad competente.<br />
        ** Adjuntar copia simple de los documentos de identidad.
      </p>

      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 4 }}>
        <thead>
          <tr><th style={{ ...th, width: "20%" }}>Parentesco</th><th style={th}>Apellidos y Nombres</th><th style={{ ...th, width: "10%" }}>Sexo</th><th style={{ ...th, width: "8%" }}>Vive</th></tr>
        </thead>
        <tbody>
          {otros.map((f, i) => (
            <tr key={i}><td style={td}>{f.parentesco}</td><td style={td}>{f.apellidosNombres}</td><td style={td}>{f.sexo}</td><td style={td}>{f.vive}</td></tr>
          ))}
        </tbody>
      </table>
      <p style={{ fontSize: "6.5pt", margin: "2px 0 6px" }}>NOTA: En caso de requerir mayor espacio para consignar más información, presente en hoja anexa.</p>

      <p style={{ fontWeight: 700, fontSize: "8pt" }}>Teléfonos de emergencia:</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, fontSize: "7.5pt" }}>
        <div style={{ display: "grid", gridTemplateColumns: "190px 1fr" }}><span style={{ border: b, padding: "1px 4px" }}>Persona a contactar en caso de emergencia:</span><span style={{ border: b, borderLeft: 0, padding: "1px 4px" }}>{valor.contactoEmergencia}</span></div>
        <div style={{ display: "grid", gridTemplateColumns: "110px 1fr" }}><span style={{ border: b, padding: "1px 4px" }}>Teléfono emergencia:</span><span style={{ border: b, borderLeft: 0, padding: "1px 4px" }}>{valor.telefonoEmergencia}</span></div>
      </div>

      <PieOficial meta={formato.meta} leyenda={LEYENDA_SGC} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-RRH-01-F02",
    revision: "01",
    nombre: "Ficha de ingreso del personal",
    anexo: "Anexo 3",
    momentoSugerido: "INTERNO",
    firmas: [{ rol: "SOLICITANTE", etiqueta: "Servidor" }],
    cabecera: { ...CABECERA_P_RRH_01, pagina: "10 de 11" },
    pie: "P-RRH-01-F02",
  },
  schema,
  valoresIniciales: (ctx) => ({
    entidad: "Corte Superior de Justicia del Santa",
    unidadOrganizacion: ctx.usuario?.dependencia || ctx.usuario?.area || "",
    puesto: ctx.usuario?.cargo ?? "",
    tipoIngreso: "",
    rucEntidad: "",
    regimenLaboral: "",
    remuneracion: "",
    fechaInicio: "",
    apellidoPaterno: ctx.usuario?.apellidoPaterno ?? "",
    apellidoMaterno: ctx.usuario?.apellidoMaterno ?? "",
    nombres: ctx.usuario?.nombres ?? "",
    genero: "",
    estadoCivil: "",
    edad: "",
    nacionalidad: "Peruana",
    lugarNacimiento: "",
    fechaNacimiento: "",
    tipoDocumento: "DNI",
    numeroDocumento: ctx.usuario?.dni ?? "",
    rucPersonal: "",
    lenguaMaterna: "Castellano",
    autoidentificacion: "",
    discapacidad: "",
    carnetDiscapacidad: "",
    detalleDiscapacidad: "",
    direccion: "",
    referencia: "",
    tipoVivienda: "",
    distrito: "",
    provincia: "",
    departamento: "",
    telefonoCasa: "",
    celular: "",
    email: ctx.usuario?.correo ?? "",
    familiaresDirectos: [],
    otrosFamiliares: [],
    contactoEmergencia: "",
    telefonoEmergencia: "",
  }),
  Formulario,
  Documento,
  resumen: (v) => ({
    asunto: `Ficha de ingreso: ${[v.apellidoPaterno, v.apellidoMaterno].filter(Boolean).join(" ")}, ${v.nombres}`.slice(0, 250),
  }),
})

export default formato
