import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, HojaA4, PieOficial, TituloAnexo } from "../../base/documento"
import { Seccion, TablaEditable, type ColumnaTabla } from "../../base/campos"
import { celda, celdaCabecera } from "../../base/util"
import { CABECERA_P_SIS_02, PIE_SGC, SEDES, TIPOS_EQUIPO } from "../comun"

/**
 * P-SIS-02 · Anexo 3 · Inventario de estado de equipos informáticos
 * (el papel trae impreso "P-SIS-01-F01" por error de copia; aquí se usa P-SIS-02-F01).
 * Registro interno del área de Informática.
 */

const fila = z.object({
  sede: z.string().max(150),
  dependencia: z.string().max(150),
  usuario: z.string().max(150),
  equipo: z.string().trim().min(1, "Indica el equipo."),
  marca: z.string().max(150),
  modelo: z.string().max(150),
  serie: z.string().max(150),
  codigoInventario: z.string().max(150),
})
type Fila = z.infer<typeof fila>

const schema = z.object({
  filas: z.array(fila).min(1, "Agrega al menos un equipo.").max(200),
})
type Datos = z.infer<typeof schema>

const COLUMNAS: ColumnaTabla<Fila>[] = [
  { clave: "sede", etiqueta: "Sede", sugerencias: SEDES, ancho: 110 },
  { clave: "dependencia", etiqueta: "Dependencia", ancho: 150 },
  { clave: "usuario", etiqueta: "Usuario", ancho: 150 },
  { clave: "equipo", etiqueta: "Equipo *", sugerencias: TIPOS_EQUIPO, ancho: 120 },
  { clave: "marca", etiqueta: "Marca", ancho: 100 },
  { clave: "modelo", etiqueta: "Modelo", ancho: 110 },
  { clave: "serie", etiqueta: "Serie", ancho: 110 },
  { clave: "codigoInventario", etiqueta: "Código inventario", ancho: 120 },
]

const filaVacia = (anterior?: Fila): Fila => ({
  sede: anterior?.sede ?? "",
  dependencia: anterior?.dependencia ?? "",
  usuario: anterior?.usuario ?? "",
  equipo: "",
  marca: "",
  modelo: "",
  serie: "",
  codigoInventario: "",
})

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  return (
    <Seccion titulo="Equipos inventariados" descripcion="Una fila por equipo. Al agregar una fila se copian la sede, dependencia y usuario de la anterior.">
      <TablaEditable
        prefijo="filas"
        columnas={COLUMNAS}
        filas={valor.filas}
        errores={errores}
        soloLectura={soloLectura}
        max={200}
        textoAgregar="Agregar equipo"
        nueva={() => filaVacia(valor.filas[valor.filas.length - 1])}
        onChange={(filas) => onChange({ ...valor, filas })}
      />
    </Seccion>
  )
}

const MIN_FILAS = 15

function Documento({ valor }: PropsDocumento<Datos>) {
  const filas: (Fila | null)[] = [...valor.filas]
  while (filas.length < MIN_FILAS) filas.push(null)
  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 3" titulo="Inventario de estado de equipos informáticos" />
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8.5pt" }}>
        <thead>
          <tr>
            {["Nº", "Sede", "Dependencia", "Usuario", "Equipo", "Marca", "Modelo", "Serie", "Código Inventario"].map((t) => (
              <th key={t} style={{ ...celdaCabecera, background: "#D9D9D9" }}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i} style={{ height: 20 }}>
              <td style={{ ...celda, textAlign: "center" }}>{f ? i + 1 : ""}</td>
              <td style={celda}>{f?.sede}</td>
              <td style={celda}>{f?.dependencia}</td>
              <td style={celda}>{f?.usuario}</td>
              <td style={celda}>{f?.equipo}</td>
              <td style={celda}>{f?.marca}</td>
              <td style={celda}>{f?.modelo}</td>
              <td style={celda}>{f?.serie}</td>
              <td style={celda}>{f?.codigoInventario}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <PieOficial meta={formato.meta} sistema={PIE_SGC.sistema} leyenda={PIE_SGC.leyenda} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-02-F01",
    revision: "01",
    nombre: "Inventario de estado de equipos informáticos",
    anexo: "Anexo 3",
    momentoSugerido: "INTERNO",
    cabecera: { ...CABECERA_P_SIS_02, pagina: "09 de 12" },
    pie: "P-SIS-02-F01",
  },
  schema,
  valoresIniciales: () => ({ filas: [filaVacia()] }),
  Formulario,
  Documento,
})

export default formato
