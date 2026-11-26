import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, Casilla, HojaA4, Linea, PieOficial, TituloAnexo } from "../../base/documento"
import { Opciones, Seccion, TablaEditable, Texto, TextoLargo, type ColumnaTabla } from "../../base/campos"
import { celda, celdaCabecera, err, formatearFecha, hoyISO, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_03, OPCIONES_RESULTADO, PIE_SGC_03, TIPOS_RESPALDO, type Satisfactorio } from "../comun"

/**
 * P-SIS-03 · Anexo 05 · Registro de ejecución y verificación de respaldo
 * (el papel no trae código de formato; se identifica como P-SIS-03-F03).
 * Firman el responsable de la ejecución y el responsable de Informática.
 */

const fila = z.object({
  sistema: z.string().trim().min(1, "Indica el sistema."),
  baseDatos: z.string().trim().min(1, "Indica la base de datos."),
  fechaHora: z.string().max(40),
  tipoRespaldo: z.string().max(60),
  resultado: z.string().max(60),
  tamano: z.string().max(120),
  ubicacion: z.string().max(200),
  verificado: z.string().max(20),
  observaciones: z.string().max(300),
})
type Fila = z.infer<typeof fila>

const schema = z.object({
  fecha: z.string().min(1, "Indica la fecha."),
  responsable: z.string().trim().min(3, "Indica el responsable."),
  filas: z.array(fila).min(1, "Agrega al menos un respaldo.").max(60),
  resultado: z.enum(["SATISFACTORIO", "NO_SATISFACTORIO"], { message: "Indica el resultado." }),
  observaciones: z.string().max(2000),
  nombreEjecucion: z.string().trim().min(3, "Indica quién ejecutó el respaldo."),
  nombreInformatica: z.string().max(150),
})
type Datos = z.infer<typeof schema>

const COLUMNAS: ColumnaTabla<Fila>[] = [
  { clave: "sistema", etiqueta: "Sistema *", ancho: 130 },
  { clave: "baseDatos", etiqueta: "Base de datos *", ancho: 130 },
  { clave: "fechaHora", etiqueta: "Fecha / hora", placeholder: "dd/mm/aaaa hh:mm", ancho: 140 },
  { clave: "tipoRespaldo", etiqueta: "Tipo de respaldo", sugerencias: TIPOS_RESPALDO, ancho: 120 },
  { clave: "resultado", etiqueta: "Resultado", sugerencias: ["Exitoso", "Con advertencias", "Fallido"], ancho: 120 },
  { clave: "tamano", etiqueta: "Tamaño / identificación", placeholder: "Ej. 2,3 GB · bk_20261126.bak", ancho: 170 },
  { clave: "ubicacion", etiqueta: "Ubicación", ancho: 150 },
  { clave: "verificado", etiqueta: "Verificado", sugerencias: ["Sí", "No"], ancho: 90 },
  { clave: "observaciones", etiqueta: "Observaciones", ancho: 150 },
]

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  const nueva = (): Fila => ({
    sistema: "", baseDatos: "", fechaHora: "", tipoRespaldo: valor.filas[valor.filas.length - 1]?.tipoRespaldo ?? "",
    resultado: "Exitoso", tamano: "", ubicacion: valor.filas[valor.filas.length - 1]?.ubicacion ?? "", verificado: "Sí", observaciones: "",
  })
  return (
    <div className="grid gap-4">
      <Seccion titulo="Datos generales">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Fecha *" tipo="date" valor={valor.fecha} soloLectura={soloLectura} error={err(errores, "fecha")} onChange={(v) => set({ fecha: v })} />
          <Texto etiqueta="Responsable *" valor={valor.responsable} soloLectura={soloLectura} error={err(errores, "responsable")} onChange={(v) => set({ responsable: v })} />
        </div>
      </Seccion>
      <Seccion titulo="Respaldos ejecutados">
        <TablaEditable prefijo="filas" columnas={COLUMNAS} filas={valor.filas} errores={errores} soloLectura={soloLectura} max={60}
          textoAgregar="Agregar respaldo" nueva={nueva} onChange={(filas) => set({ filas })} />
      </Seccion>
      <Seccion titulo="Resultado">
        <Opciones<Satisfactorio> etiqueta="Resultado *" opciones={OPCIONES_RESULTADO} valor={valor.resultado} soloLectura={soloLectura}
          error={err(errores, "resultado")} onChange={(v) => set({ resultado: v })} />
        <TextoLargo etiqueta="Observaciones" valor={valor.observaciones} soloLectura={soloLectura} onChange={(v) => set({ observaciones: v })} />
      </Seccion>
      <Seccion titulo="Responsables" descripcion="Firman digitalmente en este orden: quien ejecutó el respaldo y el responsable de Informática.">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Responsable de la ejecución *" valor={valor.nombreEjecucion} soloLectura={soloLectura} error={err(errores, "nombreEjecucion")} onChange={(v) => set({ nombreEjecucion: v })} />
          <Texto etiqueta="Responsable de Informática" valor={valor.nombreInformatica} soloLectura={soloLectura} onChange={(v) => set({ nombreInformatica: v })} />
        </div>
      </Seccion>
    </div>
  )
}

function Documento({ valor }: PropsDocumento<Datos>) {
  const filas: (Fila | null)[] = [...valor.filas]
  while (filas.length < 5) filas.push(null)
  const fecha = formatearFecha(valor.fecha)
  return (
    <HojaA4 orientacion="horizontal">
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 05" titulo="Registro de ejecución y verificación de respaldo" />
      <p style={{ fontWeight: 700 }}>Fecha: <Linea minWidth={110}>{fecha}</Linea></p>
      <p style={{ fontWeight: 700, margin: "6px 0 10px" }}>Responsable: <Linea minWidth={320}>{valor.responsable}</Linea></p>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8pt" }}>
        <thead>
          <tr>
            {["N°", "Sistema", "Base de Datos", "Fecha / Hora", "Tipo de Respaldo", "Resultado", "Tamaño / Identificación", "Ubicación", "Verificado", "Observaciones"].map((t) => (
              <th key={t} style={celdaCabecera}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i} style={{ height: 16 }}>
              <td style={{ ...celda, textAlign: "center", fontWeight: 700 }}>{i + 1}</td>
              <td style={celda}>{f?.sistema}</td>
              <td style={celda}>{f?.baseDatos}</td>
              <td style={celda}>{f?.fechaHora}</td>
              <td style={celda}>{f?.tipoRespaldo}</td>
              <td style={celda}>{f?.resultado}</td>
              <td style={celda}>{f?.tamano}</td>
              <td style={celda}>{f?.ubicacion}</td>
              <td style={{ ...celda, textAlign: "center" }}>{f?.verificado}</td>
              <td style={celda}>{f?.observaciones}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p style={{ fontWeight: 700, marginTop: 14 }}>Resultado:</p>
      {OPCIONES_RESULTADO.map((o) => (
        <p key={o.valor} style={{ display: "flex", gap: 6, alignItems: "center" }}><Casilla marcada={valor.resultado === o.valor} size={12} /> {o.etiqueta}</p>
      ))}

      <p style={{ fontWeight: 700, marginTop: 10 }}>Observaciones:</p>
      <p style={{ borderBottom: "1px solid #000", minHeight: 18, whiteSpace: "pre-wrap" }}>{valor.observaciones}</p>
      <p style={{ borderBottom: "1px solid #000", minHeight: 18 }} />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 40px", marginTop: 14 }}>
        <p style={{ fontWeight: 700, gridColumn: "1 / -1" }}>Responsable de la ejecución</p>
        <p>Nombre: <Linea minWidth={240}>{valor.nombreEjecucion}</Linea></p>
        <p>Firma: <Linea minWidth={280} /></p>
        <p style={{ fontWeight: 700, gridColumn: "1 / -1", marginTop: 8 }}>Responsable de Informática</p>
        <p>Nombre: <Linea minWidth={240}>{valor.nombreInformatica}</Linea></p>
        <p>Firma: <Linea minWidth={280} /></p>
      </div>

      <PieOficial meta={formato.meta} sistema={PIE_SGC_03.sistema} leyenda={PIE_SGC_03.leyenda} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-03-F03",
    revision: "01",
    nombre: "Registro de ejecución y verificación de respaldo",
    anexo: "Anexo 5",
    momentoSugerido: "INTERNO",
    orientacion: "horizontal",
    firmas: [
      { rol: "INGENIERO", etiqueta: "Responsable de la ejecución" },
      { rol: "RESPONSABLE", etiqueta: "Responsable de Informática" },
    ],
    cabecera: { ...CABECERA_P_SIS_03, pagina: "13 de 16" },
  },
  schema,
  valoresIniciales: (ctx) => ({
    fecha: hoyISO(ctx.fecha),
    responsable: nombreCompleto(ctx.usuario),
    filas: [{ sistema: "", baseDatos: "", fechaHora: "", tipoRespaldo: "", resultado: "Exitoso", tamano: "", ubicacion: "", verificado: "Sí", observaciones: "" }],
    resultado: undefined as unknown as Datos["resultado"],
    observaciones: "",
    nombreEjecucion: nombreCompleto(ctx.usuario),
    nombreInformatica: "",
  }),
  Formulario,
  Documento,
})

export default formato
