import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, Casilla, HojaA4, Linea, PieOficial, TituloAnexo } from "../../base/documento"
import { Opciones, Seccion, Texto, TextoLargo } from "../../base/campos"
import { err, formatearFecha, hoyISO, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_04, PIE_SGC_04 } from "../comun"

/**
 * P-SIS-04 · Anexo 05 · Formato de evaluación técnica de equipo informático en la CSJ del Santa
 * (el papel no trae código de formato; se identifica como P-SIS-04-F02).
 * Lo llena soporte técnico; firman soporte técnico y el responsable de Informática.
 */

const TIPOS_ATENCION = [
  { valor: "ASIGNACION", etiqueta: "Asignación" },
  { valor: "REASIGNACION", etiqueta: "Reasignación" },
  { valor: "REEMPLAZO", etiqueta: "Reemplazo" },
  { valor: "ADQUISICION", etiqueta: "Adquisición" },
] as const
const ESTADOS = [
  { valor: "OPERATIVO", etiqueta: "Operativo" },
  { valor: "LIMITADO", etiqueta: "Operativo con limitaciones" },
  { valor: "INOPERATIVO", etiqueta: "Inoperativo" },
  { valor: "NO_APLICA", etiqueta: "No aplica" },
] as const
const DISPONIBLE = [
  { valor: "SI", etiqueta: "Sí" },
  { valor: "NO", etiqueta: "No" },
] as const
const RESULTADOS = [
  { valor: "ASIGNACION", etiqueta: "Procede asignación" },
  { valor: "REASIGNACION", etiqueta: "Procede reasignación" },
  { valor: "REEMPLAZO", etiqueta: "Procede reemplazo" },
  { valor: "ADQUISICION", etiqueta: "Procede adquisición" },
  { valor: "NO_PROCEDE", etiqueta: "No procede" },
] as const
type TipoAtencion = (typeof TIPOS_ATENCION)[number]["valor"]
type Estado = (typeof ESTADOS)[number]["valor"]
type Disponible = (typeof DISPONIBLE)[number]["valor"]
type Resultado = (typeof RESULTADOS)[number]["valor"]

const schema = z.object({
  fecha: z.string().min(1, "Indica la fecha."),
  dependencia: z.string().trim().min(2, "Indica la dependencia."),
  usuario: z.string().trim().min(3, "Indica el usuario."),
  equipoRequerido: z.string().trim().min(2, "Indica el equipo requerido."),
  tipoAtencion: z.enum(["ASIGNACION", "REASIGNACION", "REEMPLAZO", "ADQUISICION"], { message: "Indica el tipo de atención." }),
  necesidad: z.string().trim().min(3, "Indica la necesidad identificada.").max(2000),
  actual: z.object({ marca: z.string().max(100), modelo: z.string().max(100), serie: z.string().max(100), inventario: z.string().max(100) }),
  estadoActual: z.enum(["OPERATIVO", "LIMITADO", "INOPERATIVO", "NO_APLICA"], { message: "Indica el estado del equipo actual." }),
  disponible: z.enum(["SI", "NO"], { message: "Indica si hay equipo disponible." }),
  caracteristicas: z.string().max(3000),
  resultado: z.enum(["ASIGNACION", "REASIGNACION", "REEMPLAZO", "ADQUISICION", "NO_PROCEDE"], { message: "Indica el resultado de la evaluación." }),
  observaciones: z.string().max(3000),
  nombreSoporte: z.string().trim().min(3, "Indica el servidor de soporte técnico."),
  nombreInformatica: z.string().max(150),
})
type Datos = z.infer<typeof schema>

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  const setActual = (c: Partial<Datos["actual"]>) => set({ actual: { ...valor.actual, ...c } })
  return (
    <div className="grid gap-4">
      <Seccion titulo="Datos del requerimiento">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Fecha *" tipo="date" valor={valor.fecha} soloLectura={soloLectura} error={err(errores, "fecha")} onChange={(v) => set({ fecha: v })} />
          <Texto etiqueta="Dependencia *" valor={valor.dependencia} soloLectura={soloLectura} error={err(errores, "dependencia")} onChange={(v) => set({ dependencia: v })} />
          <Texto etiqueta="Usuario *" valor={valor.usuario} soloLectura={soloLectura} error={err(errores, "usuario")} onChange={(v) => set({ usuario: v })} />
          <Texto etiqueta="Equipo requerido *" valor={valor.equipoRequerido} soloLectura={soloLectura} error={err(errores, "equipoRequerido")} onChange={(v) => set({ equipoRequerido: v })} />
        </div>
        <Opciones<TipoAtencion> etiqueta="Tipo de atención *" opciones={[...TIPOS_ATENCION]} valor={valor.tipoAtencion} soloLectura={soloLectura}
          error={err(errores, "tipoAtencion")} onChange={(v) => set({ tipoAtencion: v })} />
      </Seccion>

      <Seccion titulo="Evaluación">
        <TextoLargo etiqueta="Necesidad identificada *" valor={valor.necesidad} soloLectura={soloLectura} filas={2} error={err(errores, "necesidad")} onChange={(v) => set({ necesidad: v })} />
        <p className="text-xs font-bold text-brand-slate">Equipo actualmente asignado, si corresponde</p>
        <div className="grid gap-4 md:grid-cols-4">
          <Texto etiqueta="Marca" valor={valor.actual.marca} soloLectura={soloLectura} onChange={(v) => setActual({ marca: v })} />
          <Texto etiqueta="Modelo" valor={valor.actual.modelo} soloLectura={soloLectura} onChange={(v) => setActual({ modelo: v })} />
          <Texto etiqueta="Serie" valor={valor.actual.serie} soloLectura={soloLectura} onChange={(v) => setActual({ serie: v })} />
          <Texto etiqueta="Código de inventario" valor={valor.actual.inventario} soloLectura={soloLectura} onChange={(v) => setActual({ inventario: v })} />
        </div>
        <Opciones<Estado> etiqueta="Estado del equipo actual *" opciones={[...ESTADOS]} valor={valor.estadoActual} soloLectura={soloLectura}
          error={err(errores, "estadoActual")} onChange={(v) => set({ estadoActual: v })} />
        <Opciones<Disponible> etiqueta="¿Existe equipo disponible para asignación o reasignación? *" opciones={[...DISPONIBLE]} valor={valor.disponible} soloLectura={soloLectura}
          error={err(errores, "disponible")} onChange={(v) => set({ disponible: v })} />
        <TextoLargo etiqueta="Características técnicas recomendadas" valor={valor.caracteristicas} soloLectura={soloLectura} onChange={(v) => set({ caracteristicas: v })} />
      </Seccion>

      <Seccion titulo="Resultado de la evaluación">
        <Opciones<Resultado> etiqueta="Resultado *" opciones={[...RESULTADOS]} valor={valor.resultado} soloLectura={soloLectura}
          error={err(errores, "resultado")} onChange={(v) => set({ resultado: v })} />
        <TextoLargo etiqueta="Observaciones" valor={valor.observaciones} soloLectura={soloLectura} onChange={(v) => set({ observaciones: v })} />
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Servidor encargado del soporte técnico *" valor={valor.nombreSoporte} soloLectura={soloLectura} error={err(errores, "nombreSoporte")} onChange={(v) => set({ nombreSoporte: v })} />
          <Texto etiqueta="Responsable de Informática" valor={valor.nombreInformatica} soloLectura={soloLectura} onChange={(v) => set({ nombreInformatica: v })} />
        </div>
      </Seccion>
    </div>
  )
}

const linea = { borderBottom: "1px solid #000", minHeight: 17, whiteSpace: "pre-wrap" as const }

function Documento({ valor }: PropsDocumento<Datos>) {
  const op = (marcada: boolean, texto: string) => (
    <p key={texto} style={{ display: "flex", gap: 6, alignItems: "center", margin: "1px 0" }}><Casilla marcada={marcada} size={12} /> {texto}</p>
  )
  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 05" titulo="Formato de evaluación técnica de equipo informático en la Corte Superior de Justicia del Santa" />
      <div style={{ padding: "0 6mm" }}>
        <p><strong>Fecha:</strong> <Linea minWidth={110}>{formatearFecha(valor.fecha)}</Linea></p>
        <p style={{ marginTop: 4 }}><strong>Dependencia:</strong> <Linea minWidth={330}>{valor.dependencia}</Linea></p>
        <p style={{ marginTop: 4 }}><strong>Usuario:</strong> <Linea minWidth={360}>{valor.usuario}</Linea></p>
        <p style={{ marginTop: 4 }}><strong>Equipo requerido:</strong> <Linea minWidth={310}>{valor.equipoRequerido}</Linea></p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 8 }}>
          <div>
            <p style={{ fontWeight: 700 }}>Tipo de atención:</p>
            {TIPOS_ATENCION.map((t) => op(valor.tipoAtencion === t.valor, t.etiqueta))}
          </div>
          <div>
            <p style={{ fontWeight: 700 }}>Estado del equipo actual:</p>
            {ESTADOS.map((t) => op(valor.estadoActual === t.valor, t.etiqueta))}
          </div>
        </div>

        <p style={{ fontWeight: 700, marginTop: 8 }}>Evaluación</p>
        <p style={{ fontWeight: 700, marginTop: 4 }}>Necesidad identificada:</p>
        <p style={linea}>{valor.necesidad}</p>
        <p style={{ fontWeight: 700, marginTop: 6 }}>Equipo actualmente asignado, si corresponde:</p>
        <p style={{ marginTop: 3 }}>Marca: <Linea minWidth={130}>{valor.actual.marca}</Linea> Modelo: <Linea minWidth={130}>{valor.actual.modelo}</Linea></p>
        <p style={{ marginTop: 3 }}>Serie: <Linea minWidth={130}>{valor.actual.serie}</Linea> Código de inventario: <Linea minWidth={110}>{valor.actual.inventario}</Linea></p>

        <p style={{ fontWeight: 700, marginTop: 8 }}>¿Existe equipo disponible para asignación o reasignación?</p>
        <div style={{ display: "flex", gap: 24 }}>{DISPONIBLE.map((t) => op(valor.disponible === t.valor, t.etiqueta))}</div>

        <p style={{ fontWeight: 700, marginTop: 6 }}>Características técnicas recomendadas:</p>
        <p style={linea}>{valor.caracteristicas}</p>
        <p style={linea} />

        <p style={{ fontWeight: 700, marginTop: 8 }}>Resultado de la evaluación:</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>{RESULTADOS.map((t) => op(valor.resultado === t.valor, t.etiqueta))}</div>

        <p style={{ fontWeight: 700, marginTop: 6 }}>Observaciones:</p>
        <p style={linea}>{valor.observaciones}</p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 14 }}>
          <div>
            <p style={{ fontWeight: 700 }}>Servidor encargado del soporte técnico</p>
            <p style={{ marginTop: 6 }}>Nombre: <Linea minWidth={210}>{valor.nombreSoporte}</Linea></p>
            <p style={{ marginTop: 6 }}>Firma: <Linea minWidth={220} /></p>
          </div>
          <div>
            <p style={{ fontWeight: 700 }}>Responsable de Informática</p>
            <p style={{ marginTop: 6 }}>Nombre: <Linea minWidth={210}>{valor.nombreInformatica}</Linea></p>
            <p style={{ marginTop: 6 }}>Firma: <Linea minWidth={220} /></p>
          </div>
        </div>
      </div>
      <PieOficial meta={formato.meta} sistema={PIE_SGC_04.sistema} leyenda={PIE_SGC_04.leyenda} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-04-F02",
    revision: "01",
    nombre: "Formato de evaluación técnica de equipo informático",
    anexo: "Anexo 5",
    momentoSugerido: "ATENCION",
    firmas: [
      { rol: "INGENIERO", etiqueta: "Servidor encargado del soporte técnico" },
      { rol: "RESPONSABLE", etiqueta: "Responsable de Informática" },
    ],
    cabecera: { ...CABECERA_P_SIS_04, pagina: "12 de 16" },
  },
  schema,
  valoresIniciales: (ctx) => ({
    fecha: hoyISO(ctx.fecha),
    dependencia: ctx.solicitud?.areaSolicitante ?? "",
    usuario: nombreCompleto(ctx.solicitud?.solicitante),
    equipoRequerido: "",
    tipoAtencion: undefined as unknown as Datos["tipoAtencion"],
    necesidad: ctx.solicitud?.descripcion ?? "",
    actual: { marca: "", modelo: "", serie: "", inventario: "" },
    estadoActual: undefined as unknown as Datos["estadoActual"],
    disponible: undefined as unknown as Datos["disponible"],
    caracteristicas: "",
    resultado: undefined as unknown as Datos["resultado"],
    observaciones: "",
    nombreSoporte: nombreCompleto(ctx.usuario),
    nombreInformatica: "",
  }),
  Formulario,
  Documento,
})

export default formato
