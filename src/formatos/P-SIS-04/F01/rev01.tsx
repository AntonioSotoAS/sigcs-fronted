import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, Casilla, HojaA4, Linea, PieOficial, TituloAnexo } from "../../base/documento"
import { Check, Seccion, Texto, TextoLargo } from "../../base/campos"
import { alternar, err, formatearFecha, hoyISO, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_04, EQUIPOS_REQUERIDOS, PIE_SGC_04, TIPOS_REQUERIMIENTO } from "../comun"

/**
 * P-SIS-04 · Anexo 04 · Formato de requerimiento de equipo informático en la CSJ del Santa
 * (el papel no trae código de formato; se identifica como P-SIS-04-F01).
 * Lo llena el servidor que solicita; firman él y su jefe inmediato o administrador del área.
 */

const schema = z
  .object({
    fecha: z.string().min(1, "Indica la fecha."),
    dependencia: z.string().trim().min(2, "Indica la dependencia."),
    usuario: z.string().trim().min(3, "Indica el usuario solicitante."),
    cargo: z.string().trim().min(2, "Indica el cargo."),
    tipos: z.array(z.string()),
    tipoOtro: z.string().max(150),
    equipos: z.array(z.string()),
    equipoOtro: z.string().max(150),
    necesidad: z.string().trim().min(5, "Describe la necesidad.").max(3000),
    caracteristicas: z.string().max(3000),
    justificacion: z.string().trim().min(5, "Justifica el requerimiento.").max(3000),
    nombreJefe: z.string().max(150),
  })
  .refine((v) => v.tipos.length > 0 || v.tipoOtro.trim() !== "", { message: "Marca el tipo de requerimiento.", path: ["tipos"] })
  .refine((v) => v.equipos.length > 0 || v.equipoOtro.trim() !== "", { message: "Marca el equipo requerido.", path: ["equipos"] })

type Datos = z.infer<typeof schema>

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  return (
    <div className="grid gap-4">
      <Seccion titulo="Datos del solicitante">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Fecha *" tipo="date" valor={valor.fecha} soloLectura={soloLectura} error={err(errores, "fecha")} onChange={(v) => set({ fecha: v })} />
          <Texto etiqueta="Dependencia *" valor={valor.dependencia} soloLectura={soloLectura} error={err(errores, "dependencia")} onChange={(v) => set({ dependencia: v })} />
          <Texto etiqueta="Usuario solicitante *" valor={valor.usuario} soloLectura={soloLectura} error={err(errores, "usuario")} onChange={(v) => set({ usuario: v })} />
          <Texto etiqueta="Cargo *" valor={valor.cargo} soloLectura={soloLectura} error={err(errores, "cargo")} onChange={(v) => set({ cargo: v })} />
        </div>
      </Seccion>

      <Seccion titulo="Requerimiento" descripcion="Puedes marcar más de una opción.">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid content-start gap-2">
            <p className="text-xs font-bold text-brand-slate">Tipo de requerimiento *</p>
            {TIPOS_REQUERIMIENTO.map((t) => (
              <Check key={t} etiqueta={t} marcado={valor.tipos.includes(t)} soloLectura={soloLectura} onChange={(m) => set({ tipos: alternar(valor.tipos, t, m) })} />
            ))}
            <Texto etiqueta="Otro" valor={valor.tipoOtro} soloLectura={soloLectura} onChange={(v) => set({ tipoOtro: v })} />
            {err(errores, "tipos") && <p className="text-xs text-destructive">{err(errores, "tipos")}</p>}
          </div>
          <div className="grid content-start gap-2">
            <p className="text-xs font-bold text-brand-slate">Equipo requerido *</p>
            {EQUIPOS_REQUERIDOS.map((t) => (
              <Check key={t} etiqueta={t} marcado={valor.equipos.includes(t)} soloLectura={soloLectura} onChange={(m) => set({ equipos: alternar(valor.equipos, t, m) })} />
            ))}
            <Texto etiqueta="Otro" valor={valor.equipoOtro} soloLectura={soloLectura} onChange={(v) => set({ equipoOtro: v })} />
            {err(errores, "equipos") && <p className="text-xs text-destructive">{err(errores, "equipos")}</p>}
          </div>
        </div>
        <TextoLargo etiqueta="Descripción de la necesidad *" valor={valor.necesidad} soloLectura={soloLectura} error={err(errores, "necesidad")} onChange={(v) => set({ necesidad: v })} />
        <TextoLargo etiqueta="Características técnicas requeridas" valor={valor.caracteristicas} soloLectura={soloLectura} placeholder="Ej. procesador, memoria, almacenamiento, software" onChange={(v) => set({ caracteristicas: v })} />
        <TextoLargo etiqueta="Justificación del requerimiento *" valor={valor.justificacion} soloLectura={soloLectura} error={err(errores, "justificacion")} onChange={(v) => set({ justificacion: v })} />
      </Seccion>

      <Seccion titulo="Visto bueno" descripcion="Firman digitalmente el servidor que solicita y su jefe inmediato o el administrador del área usuaria.">
        <Texto etiqueta="Jefe inmediato o administrador del área usuaria" valor={valor.nombreJefe} soloLectura={soloLectura} onChange={(v) => set({ nombreJefe: v })} />
      </Seccion>
    </div>
  )
}

const linea = { borderBottom: "1px solid #000", minHeight: 17, whiteSpace: "pre-wrap" as const }

function Documento({ valor }: PropsDocumento<Datos>) {
  const op = (marcada: boolean, texto: React.ReactNode) => (
    <p style={{ display: "flex", gap: 6, alignItems: "center", margin: "1px 0" }}><Casilla marcada={marcada} size={12} /> {texto}</p>
  )
  const bloque = (titulo: string, texto: string) => (
    <>
      <p style={{ fontWeight: 700, marginTop: 10 }}>{titulo}</p>
      <p style={linea}>{texto}</p>
      <p style={linea} />
    </>
  )
  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 04" titulo="Formato de requerimiento de equipo informático en la Corte Superior de Justicia del Santa" />
      <div style={{ padding: "0 6mm" }}>
        <p><strong>Fecha:</strong> <Linea minWidth={110}>{formatearFecha(valor.fecha)}</Linea></p>
        <p style={{ marginTop: 5 }}><strong>Dependencia:</strong> <Linea minWidth={330}>{valor.dependencia}</Linea></p>
        <p style={{ marginTop: 5 }}><strong>Usuario solicitante:</strong> <Linea minWidth={300}>{valor.usuario}</Linea></p>
        <p style={{ marginTop: 5 }}><strong>Cargo:</strong> <Linea minWidth={370}>{valor.cargo}</Linea></p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 10 }}>
          <div>
            <p style={{ fontWeight: 700 }}>Tipo de requerimiento:</p>
            {TIPOS_REQUERIMIENTO.map((t) => <div key={t}>{op(valor.tipos.includes(t), t)}</div>)}
            {op(valor.tipoOtro.trim() !== "", <>Otro: <Linea minWidth={150}>{valor.tipoOtro}</Linea></>)}
          </div>
          <div>
            <p style={{ fontWeight: 700 }}>Equipo requerido:</p>
            {EQUIPOS_REQUERIDOS.map((t) => <div key={t}>{op(valor.equipos.includes(t), t)}</div>)}
            {op(valor.equipoOtro.trim() !== "", <>Otro: <Linea minWidth={150}>{valor.equipoOtro}</Linea></>)}
          </div>
        </div>

        {bloque("Descripción de la necesidad:", valor.necesidad)}
        {bloque("Características técnicas requeridas:", valor.caracteristicas)}
        {bloque("Justificación del requerimiento:", valor.justificacion)}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 16 }}>
          <div>
            <p style={{ fontWeight: 700 }}>Servidor que realiza la solicitud de requerimiento</p>
            <p style={{ marginTop: 6 }}>Nombre: <Linea minWidth={210}>{valor.usuario}</Linea></p>
            <p style={{ marginTop: 6 }}>Firma: <Linea minWidth={220} /></p>
          </div>
          <div>
            <p style={{ fontWeight: 700 }}>Jefe inmediato o Administrador del Área Usuaria</p>
            <p style={{ marginTop: 6 }}>Nombre: <Linea minWidth={210}>{valor.nombreJefe}</Linea></p>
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
    codigo: "P-SIS-04-F01",
    revision: "01",
    nombre: "Formato de requerimiento de equipo informático",
    anexo: "Anexo 4",
    momentoSugerido: "REGISTRO",
    firmas: [
      { rol: "SOLICITANTE", etiqueta: "Servidor que realiza la solicitud" },
      { rol: "RESPONSABLE", etiqueta: "Jefe inmediato o administrador del área usuaria" },
    ],
    cabecera: { ...CABECERA_P_SIS_04, pagina: "11 de 16" },
  },
  schema,
  valoresIniciales: (ctx) => ({
    fecha: ctx.solicitud?.fecha?.slice(0, 10) || hoyISO(ctx.fecha),
    dependencia: ctx.solicitud?.areaSolicitante ?? ctx.usuario?.area ?? "",
    usuario: nombreCompleto(ctx.solicitud?.solicitante ?? ctx.usuario),
    cargo: "",
    tipos: [],
    tipoOtro: "",
    equipos: [],
    equipoOtro: "",
    necesidad: ctx.solicitud?.descripcion ?? "",
    caracteristicas: "",
    justificacion: "",
    nombreJefe: "",
  }),
  Formulario,
  Documento,
  resumen: (v) => {
    const equipos = [...v.equipos, v.equipoOtro.trim()].filter(Boolean)
    if (!equipos.length) return {}
    return {
      asunto: `Requerimiento de equipo: ${equipos.join(", ")}`.slice(0, 250),
      descripcion: [v.necesidad, v.justificacion && `Justificación: ${v.justificacion}`].filter(Boolean).join("\n"),
    }
  },
})

export default formato
