import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, Casilla, HojaA4, Linea, PieOficial, TituloAnexo } from "../../base/documento"
import { Opciones, Seccion, Texto, TextoLargo } from "../../base/campos"
import { err, formatearFecha, hoyISO, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_03, OPCIONES_RESULTADO, PIE_SGC_03, type Satisfactorio } from "../comun"

/**
 * P-SIS-03 · Anexo 06 · Registro de prueba de restauración
 * (el papel no trae código de formato; se identifica como P-SIS-03-F04).
 * El papel repite "Copia disponible" y "Restauración ejecutada" al final de la tabla;
 * aquí cada verificación aparece una sola vez.
 */

const VERIFICACIONES = [
  { id: "copia", texto: "Copia disponible" },
  { id: "restauracion", texto: "Restauración ejecutada" },
  { id: "accesible", texto: "Base de datos accesible" },
  { id: "informacion", texto: "Información disponible" },
  { id: "integridad", texto: "Integridad de la información verificada" },
] as const
type Conformidad = "CONFORME" | "NO_CONFORME"
type IdVerificacion = (typeof VERIFICACIONES)[number]["id"]

const conformidad = z.enum(["CONFORME", "NO_CONFORME"], { message: "Indica conforme o no conforme." })

const schema = z.object({
  fecha: z.string().min(1, "Indica la fecha."),
  sistema: z.string().trim().min(1, "Indica el sistema."),
  baseDatos: z.string().trim().min(1, "Indica la base de datos."),
  copiaUtilizada: z.string().trim().min(1, "Indica la copia utilizada."),
  fechaRespaldo: z.string().min(1, "Indica la fecha del respaldo."),
  responsable: z.string().trim().min(3, "Indica el responsable de la prueba."),
  resultado: z.enum(["SATISFACTORIO", "NO_SATISFACTORIO"], { message: "Indica el resultado." }),
  verificaciones: z.object({
    copia: conformidad,
    restauracion: conformidad,
    accesible: conformidad,
    informacion: conformidad,
    integridad: conformidad,
  }),
  observaciones: z.string().max(2000),
  acciones: z.string().max(2000),
  nombreInformatica: z.string().max(150),
})
type Datos = z.infer<typeof schema>

const OPC_CONF = [
  { valor: "CONFORME" as const, etiqueta: "Conforme" },
  { valor: "NO_CONFORME" as const, etiqueta: "No conforme" },
]

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  const setVer = (id: IdVerificacion, v: Conformidad) => set({ verificaciones: { ...valor.verificaciones, [id]: v } })
  return (
    <div className="grid gap-4">
      <Seccion titulo="Datos de la prueba">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Fecha *" tipo="date" valor={valor.fecha} soloLectura={soloLectura} error={err(errores, "fecha")} onChange={(v) => set({ fecha: v })} />
          <Texto etiqueta="Sistema / aplicación *" valor={valor.sistema} soloLectura={soloLectura} error={err(errores, "sistema")} onChange={(v) => set({ sistema: v })} />
          <Texto etiqueta="Base de datos *" valor={valor.baseDatos} soloLectura={soloLectura} error={err(errores, "baseDatos")} onChange={(v) => set({ baseDatos: v })} />
          <Texto etiqueta="Copia utilizada *" valor={valor.copiaUtilizada} soloLectura={soloLectura} placeholder="Archivo o identificador del respaldo" error={err(errores, "copiaUtilizada")} onChange={(v) => set({ copiaUtilizada: v })} />
          <Texto etiqueta="Fecha del respaldo *" tipo="date" valor={valor.fechaRespaldo} soloLectura={soloLectura} error={err(errores, "fechaRespaldo")} onChange={(v) => set({ fechaRespaldo: v })} />
          <Texto etiqueta="Responsable de la prueba *" valor={valor.responsable} soloLectura={soloLectura} error={err(errores, "responsable")} onChange={(v) => set({ responsable: v })} />
        </div>
        <Opciones<Satisfactorio> etiqueta="Resultado de la prueba *" opciones={OPCIONES_RESULTADO} valor={valor.resultado} soloLectura={soloLectura}
          error={err(errores, "resultado")} onChange={(v) => set({ resultado: v })} />
      </Seccion>

      <Seccion titulo="Verificaciones realizadas">
        {!soloLectura && (
          <button type="button" className="justify-self-start text-xs font-semibold text-brand-red hover:underline"
            onClick={() => set({ verificaciones: { copia: "CONFORME", restauracion: "CONFORME", accesible: "CONFORME", informacion: "CONFORME", integridad: "CONFORME" } })}>
            Marcar todo conforme
          </button>
        )}
        {VERIFICACIONES.map((v) => (
          <Opciones<Conformidad> key={v.id} etiqueta={v.texto} opciones={OPC_CONF} valor={valor.verificaciones[v.id]} soloLectura={soloLectura}
            error={err(errores, `verificaciones.${v.id}`)} onChange={(x) => setVer(v.id, x)} />
        ))}
      </Seccion>

      <Seccion titulo="Observaciones y acciones">
        <TextoLargo etiqueta="Observaciones" valor={valor.observaciones} soloLectura={soloLectura} onChange={(v) => set({ observaciones: v })} />
        <TextoLargo etiqueta="Acciones realizadas, cuando corresponda" valor={valor.acciones} soloLectura={soloLectura} onChange={(v) => set({ acciones: v })} />
        <Texto etiqueta="Responsable de Informática" valor={valor.nombreInformatica} soloLectura={soloLectura} onChange={(v) => set({ nombreInformatica: v })} />
      </Seccion>
    </div>
  )
}

const linea = { borderBottom: "1px solid #000", minHeight: 18, whiteSpace: "pre-wrap" as const }
const tdV = { border: "1px solid #000", padding: "2px 6px" }

function Documento({ valor }: PropsDocumento<Datos>) {
  const dato = (etiqueta: string, v: string, ancho = 260) => (
    <p style={{ margin: "7px 0" }}><strong>{etiqueta}:</strong> <Linea minWidth={ancho}>{v}</Linea></p>
  )
  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 06" titulo="Registro de prueba de restauración" />
      <div style={{ padding: "0 6mm" }}>
        {dato("Fecha", formatearFecha(valor.fecha), 110)}
        {dato("Sistema / Aplicación", valor.sistema)}
        {dato("Base de Datos", valor.baseDatos, 300)}
        {dato("Copia utilizada", valor.copiaUtilizada, 300)}
        {dato("Fecha del respaldo", formatearFecha(valor.fechaRespaldo), 110)}
        {dato("Responsable de la prueba", valor.responsable, 230)}

        <p style={{ fontWeight: 700, marginTop: 8 }}>Resultado de la prueba</p>
        {OPCIONES_RESULTADO.map((o) => (
          <p key={o.valor} style={{ display: "flex", gap: 6, alignItems: "center" }}><Casilla marcada={valor.resultado === o.valor} size={12} /> {o.etiqueta}</p>
        ))}

        <p style={{ fontWeight: 700, margin: "12px 0 6px" }}>Verificaciones realizadas</p>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ ...tdV, textAlign: "left" }}>Verificación</th>
              <th style={{ ...tdV, textAlign: "left" }} colSpan={2}>Resultado</th>
            </tr>
          </thead>
          <tbody>
            {VERIFICACIONES.map((v) => (
              <tr key={v.id}>
                <td style={tdV}>{v.texto}</td>
                <td style={{ ...tdV, width: "20%" }}><Casilla marcada={valor.verificaciones[v.id] === "CONFORME"} size={11} /> Conforme</td>
                <td style={{ ...tdV, width: "20%" }}><Casilla marcada={valor.verificaciones[v.id] === "NO_CONFORME"} size={11} /> No conforme</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p style={{ fontWeight: 700, marginTop: 14 }}>Observaciones:</p>
        <p style={linea}>{valor.observaciones}</p>
        <p style={linea} />
        <p style={{ fontWeight: 700, marginTop: 12 }}>Acciones realizadas, cuando corresponda:</p>
        <p style={linea}>{valor.acciones}</p>
        <p style={linea} />

        <p style={{ fontWeight: 700, marginTop: 14 }}>Responsable de la prueba</p>
        <p>Nombre: <Linea minWidth={240}>{valor.responsable}</Linea></p>
        <p>Firma: <Linea minWidth={250} /></p>
        <p style={{ fontWeight: 700, marginTop: 10 }}>Responsable de Informática</p>
        <p>Nombre: <Linea minWidth={240}>{valor.nombreInformatica}</Linea></p>
        <p>Firma: <Linea minWidth={250} /></p>
      </div>
      <PieOficial meta={formato.meta} sistema={PIE_SGC_03.sistema} leyenda={PIE_SGC_03.leyenda} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-03-F04",
    revision: "01",
    nombre: "Registro de prueba de restauración",
    anexo: "Anexo 6",
    momentoSugerido: "INTERNO",
    firmas: [
      { rol: "INGENIERO", etiqueta: "Responsable de la prueba" },
      { rol: "RESPONSABLE", etiqueta: "Responsable de Informática" },
    ],
    cabecera: { ...CABECERA_P_SIS_03, pagina: "14 de 16" },
  },
  schema,
  valoresIniciales: (ctx) => ({
    fecha: hoyISO(ctx.fecha),
    sistema: "",
    baseDatos: "",
    copiaUtilizada: "",
    fechaRespaldo: "",
    responsable: nombreCompleto(ctx.usuario),
    resultado: undefined as unknown as Datos["resultado"],
    verificaciones: {} as Datos["verificaciones"],
    observaciones: "",
    acciones: "",
    nombreInformatica: "",
  }),
  Formulario,
  Documento,
})

export default formato
