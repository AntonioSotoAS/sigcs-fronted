import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, HojaA4, PieOficial, TituloAnexo } from "../../base/documento"
import { Seccion, TablaEditable, type ColumnaTabla } from "../../base/campos"
import { celda, celdaCabecera, formatearFecha, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_04, EQUIPOS_REQUERIDOS, PIE_SGC_04, TIPOS_REQUERIMIENTO } from "../comun"

/**
 * P-SIS-04 · Anexo 07 · Registro de requerimientos de equipos informáticos
 * (el papel dice "AENXO 07" y no trae código de formato; se identifica como P-SIS-04-F04).
 */

const RESULTADOS = ["Asignado", "Reasignado", "Reemplazado", "En adquisición", "No procede", "Pendiente"] as const

const fila = z.object({
  fecha: z.string(),
  dependencia: z.string().trim().min(1, "Indica la dependencia."),
  usuario: z.string().max(150),
  equipo: z.string().trim().min(1, "Indica el equipo requerido."),
  tipo: z.string().max(80),
  resultado: z.string().max(80),
  fechaAtencion: z.string(),
  responsable: z.string().max(150),
  observaciones: z.string().max(300),
})
type Fila = z.infer<typeof fila>

const schema = z.object({ filas: z.array(fila).min(1, "Agrega al menos un requerimiento.").max(300) })
type Datos = z.infer<typeof schema>

const COLUMNAS: ColumnaTabla<Fila>[] = [
  { clave: "fecha", etiqueta: "Fecha", tipo: "date", ancho: 140 },
  { clave: "dependencia", etiqueta: "Dependencia *", ancho: 150 },
  { clave: "usuario", etiqueta: "Usuario", ancho: 150 },
  { clave: "equipo", etiqueta: "Equipo requerido *", sugerencias: EQUIPOS_REQUERIDOS, ancho: 150 },
  { clave: "tipo", etiqueta: "Tipo de requerimiento", sugerencias: TIPOS_REQUERIMIENTO, ancho: 150 },
  { clave: "resultado", etiqueta: "Resultado", sugerencias: RESULTADOS, ancho: 120 },
  { clave: "fechaAtencion", etiqueta: "Fecha de atención", tipo: "date", ancho: 140 },
  { clave: "responsable", etiqueta: "Responsable", ancho: 150 },
  { clave: "observaciones", etiqueta: "Observaciones", ancho: 160 },
]

function Formulario({ valor, onChange, soloLectura, errores, contexto }: PropsFormulario<Datos>) {
  const nueva = (): Fila => ({
    fecha: "", dependencia: "", usuario: "", equipo: "", tipo: "", resultado: "", fechaAtencion: "",
    responsable: valor.filas[valor.filas.length - 1]?.responsable ?? nombreCompleto(contexto.usuario), observaciones: "",
  })
  return (
    <Seccion titulo="Requerimientos registrados" descripcion="Una fila por requerimiento.">
      <TablaEditable prefijo="filas" columnas={COLUMNAS} filas={valor.filas} errores={errores} soloLectura={soloLectura} max={300}
        textoAgregar="Agregar requerimiento" nueva={nueva} onChange={(filas) => onChange({ ...valor, filas })} />
    </Seccion>
  )
}

function Documento({ valor }: PropsDocumento<Datos>) {
  const filas: (Fila | null)[] = [...valor.filas]
  while (filas.length < 6) filas.push(null)
  return (
    <HojaA4 orientacion="horizontal">
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 07" titulo="Registro de requerimientos de equipos informáticos" />
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8.5pt" }}>
        <thead>
          <tr>
            {["N°", "Fecha", "Dependencia", "Usuario", "Equipo requerido", "Tipo de requerimiento", "Resultado", "Fecha de atención", "Responsable", "Observaciones"].map((t) => (
              <th key={t} style={celdaCabecera}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i} style={{ height: 22 }}>
              <td style={{ ...celda, textAlign: "center", fontWeight: 700 }}>{i + 1}</td>
              <td style={{ ...celda, textAlign: "center" }}>{formatearFecha(f?.fecha)}</td>
              <td style={celda}>{f?.dependencia}</td>
              <td style={celda}>{f?.usuario}</td>
              <td style={celda}>{f?.equipo}</td>
              <td style={celda}>{f?.tipo}</td>
              <td style={celda}>{f?.resultado}</td>
              <td style={{ ...celda, textAlign: "center" }}>{formatearFecha(f?.fechaAtencion)}</td>
              <td style={celda}>{f?.responsable}</td>
              <td style={celda}>{f?.observaciones}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <PieOficial meta={formato.meta} sistema={PIE_SGC_04.sistema} leyenda={PIE_SGC_04.leyenda} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-04-F04",
    revision: "01",
    nombre: "Registro de requerimientos de equipos informáticos",
    anexo: "Anexo 7",
    momentoSugerido: "INTERNO",
    orientacion: "horizontal",
    cabecera: { ...CABECERA_P_SIS_04, pagina: "16 de 16" },
  },
  schema,
  valoresIniciales: (ctx) => ({
    filas: [{ fecha: "", dependencia: "", usuario: "", equipo: "", tipo: "", resultado: "", fechaAtencion: "", responsable: nombreCompleto(ctx.usuario), observaciones: "" }],
  }),
  Formulario,
  Documento,
})

export default formato
