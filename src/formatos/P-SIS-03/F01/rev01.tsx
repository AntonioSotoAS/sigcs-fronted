import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, HojaA4, PieOficial, TituloAnexo } from "../../base/documento"
import { Seccion, TablaEditable, type ColumnaTabla } from "../../base/campos"
import { celda, celdaCabecera, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_03, CRITICIDADES, PERIODICIDADES, PIE_SGC_03, TIPOS_RESPALDO } from "../comun"

/**
 * P-SIS-03 · Anexo 03 · Registro de bases de datos sujetas a respaldo
 * (el papel no trae código de formato; se identifica como P-SIS-03-F01).
 */

const fila = z.object({
  sistema: z.string().trim().min(1, "Indica el sistema."),
  baseDatos: z.string().trim().min(1, "Indica la base de datos."),
  responsable: z.string().max(150),
  criticidad: z.string().max(40),
  tipoRespaldo: z.string().max(60),
  periodicidad: z.string().max(60),
  ubicacion: z.string().max(200),
  retencion: z.string().max(60),
  observaciones: z.string().max(300),
})
type Fila = z.infer<typeof fila>

const schema = z.object({ filas: z.array(fila).min(1, "Agrega al menos una base de datos.").max(100) })
type Datos = z.infer<typeof schema>

const COLUMNAS: ColumnaTabla<Fila>[] = [
  { clave: "sistema", etiqueta: "Sistema / Aplicación *", ancho: 150 },
  { clave: "baseDatos", etiqueta: "Base de datos *", ancho: 140 },
  { clave: "responsable", etiqueta: "Responsable", ancho: 150 },
  { clave: "criticidad", etiqueta: "Criticidad", sugerencias: CRITICIDADES, ancho: 100 },
  { clave: "tipoRespaldo", etiqueta: "Tipo de respaldo", sugerencias: TIPOS_RESPALDO, ancho: 130 },
  { clave: "periodicidad", etiqueta: "Periodicidad", sugerencias: PERIODICIDADES, ancho: 110 },
  { clave: "ubicacion", etiqueta: "Ubicación del respaldo", placeholder: "Servidor / ruta / NAS", ancho: 170 },
  { clave: "retencion", etiqueta: "Tiempo de retención", placeholder: "Ej. 30 días", ancho: 120 },
  { clave: "observaciones", etiqueta: "Observaciones", ancho: 160 },
]

const filaVacia = (responsable = ""): Fila => ({
  sistema: "", baseDatos: "", responsable, criticidad: "", tipoRespaldo: "", periodicidad: "", ubicacion: "", retencion: "", observaciones: "",
})

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  return (
    <Seccion titulo="Bases de datos sujetas a respaldo" descripcion="Una fila por base de datos.">
      <TablaEditable prefijo="filas" columnas={COLUMNAS} filas={valor.filas} errores={errores} soloLectura={soloLectura} max={100}
        textoAgregar="Agregar base de datos" nueva={() => filaVacia(valor.filas[valor.filas.length - 1]?.responsable)}
        onChange={(filas) => onChange({ ...valor, filas })} />
    </Seccion>
  )
}

function Documento({ valor }: PropsDocumento<Datos>) {
  const filas: (Fila | null)[] = [...valor.filas]
  while (filas.length < 5) filas.push(null)
  return (
    <HojaA4 orientacion="horizontal">
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 03" titulo="Registro de bases de datos sujetas a respaldo" />
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8.5pt" }}>
        <thead>
          <tr>
            {["N°", "Sistema / Aplicación", "Base de Datos", "Responsable", "Criticidad", "Tipo de Respaldo", "Periodicidad", "Ubicación del Respaldo", "Tiempo de Retención", "Observaciones"].map((t) => (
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
              <td style={celda}>{f?.responsable}</td>
              <td style={celda}>{f?.criticidad}</td>
              <td style={celda}>{f?.tipoRespaldo}</td>
              <td style={celda}>{f?.periodicidad}</td>
              <td style={celda}>{f?.ubicacion}</td>
              <td style={celda}>{f?.retencion}</td>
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
    codigo: "P-SIS-03-F01",
    revision: "01",
    nombre: "Registro de bases de datos sujetas a respaldo",
    anexo: "Anexo 3",
    momentoSugerido: "INTERNO",
    orientacion: "horizontal",
    cabecera: { ...CABECERA_P_SIS_03, pagina: "11 de 16" },
  },
  schema,
  valoresIniciales: (ctx) => ({ filas: [filaVacia(nombreCompleto(ctx.usuario))] }),
  Formulario,
  Documento,
})

export default formato
