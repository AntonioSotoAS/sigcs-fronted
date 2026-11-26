import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, HojaA4, PieOficial, TituloAnexo } from "../../base/documento"
import { Seccion, TablaEditable, type ColumnaTabla } from "../../base/campos"
import { celda, celdaCabecera, formatearFecha, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_02, PIE_SGC, SEDES, TIPOS_EQUIPO } from "../comun"

/**
 * P-SIS-02 · Anexo 4 · Cronograma de mantenimiento preventivo del hardware
 * (el papel trae impreso "P-SIS-01-F02" por error de copia; aquí se usa P-SIS-02-F02).
 * Registro interno del área de Informática.
 */

const FRECUENCIAS = ["Mensual", "Bimestral", "Trimestral", "Semestral", "Anual"] as const

const fila = z
  .object({
    sede: z.string().max(150),
    dependencia: z.string().trim().min(1, "Indica la dependencia."),
    equipo: z.string().trim().min(1, "Indica el equipo."),
    frecuencia: z.string().max(60),
    fechaInicio: z.string(),
    fechaFin: z.string(),
    responsable: z.string().max(150),
    supervisor: z.string().max(150),
  })
  .refine((f) => !f.fechaInicio || !f.fechaFin || f.fechaFin >= f.fechaInicio, {
    message: "La fecha de fin no puede ser anterior al inicio.",
    path: ["fechaFin"],
  })
type Fila = z.infer<typeof fila>

const schema = z.object({
  filas: z.array(fila).min(1, "Agrega al menos una actividad.").max(200),
})
type Datos = z.infer<typeof schema>

const COLUMNAS: ColumnaTabla<Fila>[] = [
  { clave: "sede", etiqueta: "Sede", sugerencias: SEDES, ancho: 110 },
  { clave: "dependencia", etiqueta: "Dependencia *", ancho: 160 },
  { clave: "equipo", etiqueta: "Equipo *", sugerencias: TIPOS_EQUIPO, ancho: 120 },
  { clave: "frecuencia", etiqueta: "Frecuencia", sugerencias: FRECUENCIAS, ancho: 110 },
  { clave: "fechaInicio", etiqueta: "Fecha de inicio", tipo: "date", ancho: 140 },
  { clave: "fechaFin", etiqueta: "Fecha de fin", tipo: "date", ancho: 140 },
  { clave: "responsable", etiqueta: "Responsable de mantenimiento", ancho: 170 },
  { clave: "supervisor", etiqueta: "Supervisor", ancho: 150 },
]

function Formulario({ valor, onChange, soloLectura, errores, contexto }: PropsFormulario<Datos>) {
  const nueva = (): Fila => {
    const ant = valor.filas[valor.filas.length - 1]
    return {
      sede: ant?.sede ?? "",
      dependencia: "",
      equipo: "",
      frecuencia: ant?.frecuencia ?? "Semestral",
      fechaInicio: "",
      fechaFin: "",
      responsable: ant?.responsable ?? nombreCompleto(contexto.usuario),
      supervisor: ant?.supervisor ?? "",
    }
  }
  return (
    <Seccion titulo="Programación del mantenimiento" descripcion="Una fila por dependencia y equipo. Sede, frecuencia, responsable y supervisor se copian de la fila anterior.">
      <TablaEditable
        prefijo="filas"
        columnas={COLUMNAS}
        filas={valor.filas}
        errores={errores}
        soloLectura={soloLectura}
        max={200}
        textoAgregar="Agregar actividad"
        nueva={nueva}
        onChange={(filas) => onChange({ ...valor, filas })}
      />
    </Seccion>
  )
}

const MIN_FILAS = 14

function Documento({ valor }: PropsDocumento<Datos>) {
  const filas: (Fila | null)[] = [...valor.filas]
  while (filas.length < MIN_FILAS) filas.push(null)
  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 4" titulo="Cronograma de mantenimiento preventivo del hardware" />
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8pt", marginTop: 24 }}>
        <thead>
          <tr>
            {["N°", "SEDE", "DEPENDENCIA", "EQUIPO", "FRECUENCIA", "FECHA DE INICIO", "FECHA DE FIN", "RESPONSABLE DE MANTENIMIENTO", "SUPERVISOR"].map((t) => (
              <th key={t} style={{ ...celdaCabecera, background: "#D9D9D9", fontSize: "7.5pt" }}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i} style={{ height: 18 }}>
              <td style={{ ...celda, textAlign: "center" }}>{f ? i + 1 : ""}</td>
              <td style={celda}>{f?.sede}</td>
              <td style={celda}>{f?.dependencia}</td>
              <td style={celda}>{f?.equipo}</td>
              <td style={celda}>{f?.frecuencia}</td>
              <td style={{ ...celda, textAlign: "center" }}>{formatearFecha(f?.fechaInicio)}</td>
              <td style={{ ...celda, textAlign: "center" }}>{formatearFecha(f?.fechaFin)}</td>
              <td style={celda}>{f?.responsable}</td>
              <td style={celda}>{f?.supervisor}</td>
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
    codigo: "P-SIS-02-F02",
    revision: "01",
    nombre: "Cronograma de mantenimiento preventivo del hardware",
    anexo: "Anexo 4",
    momentoSugerido: "INTERNO",
    cabecera: { ...CABECERA_P_SIS_02, pagina: "10 de 12" },
    pie: "P-SIS-02-F02",
  },
  schema,
  valoresIniciales: (ctx) => ({
    filas: [{
      sede: "",
      dependencia: "",
      equipo: "",
      frecuencia: "Semestral",
      fechaInicio: "",
      fechaFin: "",
      responsable: nombreCompleto(ctx.usuario),
      supervisor: "",
    }],
  }),
  Formulario,
  Documento,
})

export default formato
