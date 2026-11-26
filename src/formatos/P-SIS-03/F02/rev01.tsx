import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, HojaA4, PieOficial, TituloAnexo } from "../../base/documento"
import { Seccion, TablaEditable, type ColumnaTabla } from "../../base/campos"
import { celda, celdaCabecera, formatearFecha, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_03, PERIODICIDADES, PIE_SGC_03, TIPOS_RESPALDO } from "../comun"

/**
 * P-SIS-03 · Anexo 04 · Cronograma de respaldo de bases de datos
 * (el papel no trae código de formato; se identifica como P-SIS-03-F02).
 */

const fila = z.object({
  sistema: z.string().trim().min(1, "Indica el sistema."),
  baseDatos: z.string().trim().min(1, "Indica la base de datos."),
  tipoRespaldo: z.string().max(60),
  frecuencia: z.string().max(60),
  fechaInicio: z.string(),
  responsable: z.string().max(150),
  supervisor: z.string().max(150),
  observaciones: z.string().max(300),
})
type Fila = z.infer<typeof fila>

const schema = z.object({ filas: z.array(fila).min(1, "Agrega al menos una base de datos.").max(100) })
type Datos = z.infer<typeof schema>

const COLUMNAS: ColumnaTabla<Fila>[] = [
  { clave: "sistema", etiqueta: "Sistema / Aplicación *", ancho: 150 },
  { clave: "baseDatos", etiqueta: "Base de datos *", ancho: 140 },
  { clave: "tipoRespaldo", etiqueta: "Tipo de respaldo", sugerencias: TIPOS_RESPALDO, ancho: 130 },
  { clave: "frecuencia", etiqueta: "Frecuencia", sugerencias: PERIODICIDADES, ancho: 110 },
  { clave: "fechaInicio", etiqueta: "Fecha de inicio", tipo: "date", ancho: 140 },
  { clave: "responsable", etiqueta: "Responsable", ancho: 150 },
  { clave: "supervisor", etiqueta: "Supervisor", ancho: 150 },
  { clave: "observaciones", etiqueta: "Observaciones", ancho: 160 },
]

function Formulario({ valor, onChange, soloLectura, errores, contexto }: PropsFormulario<Datos>) {
  const nueva = (): Fila => {
    const ant = valor.filas[valor.filas.length - 1]
    return {
      sistema: "", baseDatos: "", tipoRespaldo: ant?.tipoRespaldo ?? "", frecuencia: ant?.frecuencia ?? "",
      fechaInicio: ant?.fechaInicio ?? "", responsable: ant?.responsable ?? nombreCompleto(contexto.usuario),
      supervisor: ant?.supervisor ?? "", observaciones: "",
    }
  }
  return (
    <Seccion titulo="Cronograma de respaldos" descripcion="Una fila por base de datos. Tipo, frecuencia, fecha, responsable y supervisor se copian de la fila anterior.">
      <TablaEditable prefijo="filas" columnas={COLUMNAS} filas={valor.filas} errores={errores} soloLectura={soloLectura} max={100}
        textoAgregar="Agregar base de datos" nueva={nueva} onChange={(filas) => onChange({ ...valor, filas })} />
    </Seccion>
  )
}

function Documento({ valor }: PropsDocumento<Datos>) {
  const filas: (Fila | null)[] = [...valor.filas]
  while (filas.length < 5) filas.push(null)
  return (
    <HojaA4 orientacion="horizontal">
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 04" titulo="Cronograma de respaldo de bases de datos" />
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8.5pt" }}>
        <thead>
          <tr>
            {["N°", "Sistema / Aplicación", "Base de Datos", "Tipo de Respaldo", "Frecuencia", "Fecha de Inicio", "Responsable", "Supervisor", "Observaciones"].map((t) => (
              <th key={t} style={celdaCabecera}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i} style={{ height: 22 }}>
              <td style={{ ...celda, textAlign: "center", fontWeight: 700 }}>{i + 1}</td>
              <td style={celda}>{f?.sistema}</td>
              <td style={celda}>{f?.baseDatos}</td>
              <td style={celda}>{f?.tipoRespaldo}</td>
              <td style={celda}>{f?.frecuencia}</td>
              <td style={{ ...celda, textAlign: "center" }}>{formatearFecha(f?.fechaInicio)}</td>
              <td style={celda}>{f?.responsable}</td>
              <td style={celda}>{f?.supervisor}</td>
              <td style={celda}>{f?.observaciones}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <PieOficial meta={formato.meta} sistema={PIE_SGC_03.sistema} leyenda={PIE_SGC_03.leyenda} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-03-F02",
    revision: "01",
    nombre: "Cronograma de respaldo de bases de datos",
    anexo: "Anexo 4",
    momentoSugerido: "INTERNO",
    orientacion: "horizontal",
    cabecera: { ...CABECERA_P_SIS_03, pagina: "12 de 16" },
  },
  schema,
  valoresIniciales: (ctx) => ({
    filas: [{ sistema: "", baseDatos: "", tipoRespaldo: "", frecuencia: "", fechaInicio: "", responsable: nombreCompleto(ctx.usuario), supervisor: "", observaciones: "" }],
  }),
  Formulario,
  Documento,
})

export default formato
