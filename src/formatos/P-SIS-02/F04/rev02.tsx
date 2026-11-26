import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, Casilla, HojaA4, PieOficial, TituloAnexo } from "../../base/documento"
import { Check, Opciones, Seccion, Texto, TextoLargo } from "../../base/campos"
import { err, formatearFecha, hoyISO, horaActual, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_02, PIE_SGC } from "../comun"

/**
 * P-SIS-02 · Anexo 6 · Ficha de atención técnica (P-SIS-02-F04 Rev. 02)
 * La llena quien atiende; firman el Coordinador de Informática y el usuario.
 */

const EQUIPOS_FIJOS = ["CPU", "MONITOR", "TECLADO", "MOUSE", "ESTABILIZADOR", "IMPRESORA"] as const
const TIPOS_LLAMADA = [
  { valor: "TELEFONO", etiqueta: "Teléfono" },
  { valor: "PERSONAL", etiqueta: "Personal" },
  { valor: "OTROS", etiqueta: "Otros" },
] as const
const ESTADOS = [
  { valor: "RESUELTO", etiqueta: "Resuelto" },
  { valor: "PENDIENTE_GARANTIA", etiqueta: "Pendiente por garantía" },
  { valor: "PENDIENTE_REPUESTO", etiqueta: "Pendiente por repuesto" },
] as const
type TipoLlamada = (typeof TIPOS_LLAMADA)[number]["valor"]
type Estado = (typeof ESTADOS)[number]["valor"]

const equipo = z.object({
  marcado: z.boolean(),
  nombre: z.string().max(60),
  marca: z.string().max(100),
  modelo: z.string().max(100),
  serie: z.string().max(100),
})
type Equipo = z.infer<typeof equipo>

const schema = z
  .object({
    sede: z.string().max(100),
    fechaInicio: z.string().min(1, "Indica la fecha de inicio."),
    horaInicio: z.string(),
    fechaTermino: z.string(),
    horaTermino: z.string(),
    tipoLlamada: z.enum(["TELEFONO", "PERSONAL", "OTROS"], { message: "Elige el tipo de llamada." }),
    nombre: z.string().trim().min(3, "Indica el nombre del usuario."),
    dependencia: z.string().trim().min(2, "Indica la dependencia."),
    motivo: z.string().trim().min(3, "Indica el motivo de la llamada."),
    equipos: z.array(equipo).length(7),
    estado: z.enum(["RESUELTO", "PENDIENTE_GARANTIA", "PENDIENTE_REPUESTO"], { message: "Indica el estado." }),
    prestamo: z.object({ marca: z.string().max(100), modelo: z.string().max(100), serie: z.string().max(100), ci: z.string().max(100) }),
    detalles: z.string().trim().min(3, "Describe el servicio realizado.").max(3000),
    observaciones: z.string().max(3000),
  })
  .refine((v) => v.equipos.some((e) => e.marcado), { message: "Marca al menos un equipo.", path: ["equipos"] })
  .refine((v) => !v.fechaTermino || v.fechaTermino >= v.fechaInicio, { message: "La fecha de término no puede ser anterior al inicio.", path: ["fechaTermino"] })

type Datos = z.infer<typeof schema>

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  const setEquipo = (i: number, c: Partial<Equipo>) => set({ equipos: valor.equipos.map((e, j) => (j === i ? { ...e, ...c } : e)) })
  return (
    <div className="grid gap-4">
      <Seccion titulo="Atención">
        <div className="grid gap-4 md:grid-cols-4">
          <Texto etiqueta="Sede" valor={valor.sede} soloLectura={soloLectura} onChange={(v) => set({ sede: v })} />
          <Texto etiqueta="Fecha inicio *" tipo="date" valor={valor.fechaInicio} soloLectura={soloLectura} error={err(errores, "fechaInicio")} onChange={(v) => set({ fechaInicio: v })} />
          <Texto etiqueta="Hora inicio" tipo="time" valor={valor.horaInicio} soloLectura={soloLectura} onChange={(v) => set({ horaInicio: v })} />
          <div className="hidden md:block" />
          <div className="hidden md:block" />
          <Texto etiqueta="Fecha término" tipo="date" valor={valor.fechaTermino} soloLectura={soloLectura} error={err(errores, "fechaTermino")} onChange={(v) => set({ fechaTermino: v })} />
          <Texto etiqueta="Hora término" tipo="time" valor={valor.horaTermino} soloLectura={soloLectura} onChange={(v) => set({ horaTermino: v })} />
        </div>
        <Opciones<TipoLlamada> etiqueta="Tipo de llamada *" opciones={[...TIPOS_LLAMADA]} valor={valor.tipoLlamada} soloLectura={soloLectura}
          error={err(errores, "tipoLlamada")} onChange={(v) => set({ tipoLlamada: v })} />
      </Seccion>

      <Seccion titulo="Datos del usuario">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Nombre *" valor={valor.nombre} soloLectura={soloLectura} error={err(errores, "nombre")} onChange={(v) => set({ nombre: v })} />
          <Texto etiqueta="Dependencia *" valor={valor.dependencia} soloLectura={soloLectura} error={err(errores, "dependencia")} onChange={(v) => set({ dependencia: v })} />
        </div>
        <TextoLargo etiqueta="Motivo de la llamada *" valor={valor.motivo} soloLectura={soloLectura} filas={2} error={err(errores, "motivo")} onChange={(v) => set({ motivo: v })} />
      </Seccion>

      <Seccion titulo="Datos del equipo" descripcion="Marca los equipos atendidos y completa sus datos.">
        <div className="grid gap-2">
          {valor.equipos.map((e, i) => (
            <div key={i} className="grid items-center gap-2 md:grid-cols-[170px_1fr_1fr_1fr]">
              {i < EQUIPOS_FIJOS.length ? (
                <Check etiqueta={EQUIPOS_FIJOS[i]} marcado={e.marcado} soloLectura={soloLectura} onChange={(m) => setEquipo(i, { marcado: m })} />
              ) : (
                <Texto etiqueta="Otro equipo" valor={e.nombre} soloLectura={soloLectura} placeholder="Ej. Escáner"
                  onChange={(v) => setEquipo(i, { nombre: v, marcado: v.trim() !== "" })} />
              )}
              <Texto etiqueta="Marca" valor={e.marca} soloLectura={soloLectura} onChange={(v) => setEquipo(i, { marca: v, marcado: e.marcado || v.trim() !== "" })} />
              <Texto etiqueta="Modelo" valor={e.modelo} soloLectura={soloLectura} onChange={(v) => setEquipo(i, { modelo: v, marcado: e.marcado || v.trim() !== "" })} />
              <Texto etiqueta="Serie" valor={e.serie} soloLectura={soloLectura} onChange={(v) => setEquipo(i, { serie: v, marcado: e.marcado || v.trim() !== "" })} />
            </div>
          ))}
        </div>
        {err(errores, "equipos") && <p className="text-xs text-destructive">{err(errores, "equipos")}</p>}
      </Seccion>

      <Seccion titulo="Estado">
        <Opciones<Estado> etiqueta="Estado de la atención *" opciones={[...ESTADOS]} valor={valor.estado} soloLectura={soloLectura}
          error={err(errores, "estado")} onChange={(v) => set({ estado: v })} />
        <p className="text-xs font-semibold text-brand-slate">En caso de préstamo o cambio:</p>
        <div className="grid gap-4 md:grid-cols-4">
          {(["marca", "modelo", "serie", "ci"] as const).map((k) => (
            <Texto key={k} etiqueta={k === "ci" ? "C.I." : k[0].toUpperCase() + k.slice(1)} valor={valor.prestamo[k]} soloLectura={soloLectura}
              onChange={(v) => set({ prestamo: { ...valor.prestamo, [k]: v } })} />
          ))}
        </div>
      </Seccion>

      <Seccion titulo="Servicio">
        <TextoLargo etiqueta="Detalles del servicio *" valor={valor.detalles} soloLectura={soloLectura} error={err(errores, "detalles")} onChange={(v) => set({ detalles: v })} />
        <TextoLargo etiqueta="Observaciones" valor={valor.observaciones} soloLectura={soloLectura} onChange={(v) => set({ observaciones: v })} />
      </Seccion>
    </div>
  )
}

const b = "1.5px solid #000"
const lineaDato = { borderBottom: "1px solid #000", display: "inline-block", minWidth: 70, padding: "0 3px", minHeight: "1.2em" } as const

function Documento({ valor }: PropsDocumento<Datos>) {
  const nombreEquipo = (i: number) => (i < EQUIPOS_FIJOS.length ? EQUIPOS_FIJOS[i] : valor.equipos[i].nombre)
  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 6" titulo="Ficha de atención técnica" />

      <div style={{ border: b, fontSize: "8.5pt" }}>
        {/* Encabezado de la ficha */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 210px", borderBottom: b }}>
          <div style={{ display: "grid", gridTemplateColumns: "48px 1fr auto", alignItems: "center", gap: 8, padding: "6px 8px" }}>
            <img src="/formatos/isotipo-pj.png" alt="" style={{ width: 40 }} />
            <div style={{ fontWeight: 700, lineHeight: 1.6 }}>
              <p>Corte Superior de Justicia del Santa</p>
              <p>Oficina de Informática</p>
              <p>Soporte Técnico</p>
            </div>
            <p style={{ fontWeight: 800, fontSize: "13pt", textAlign: "center", lineHeight: 1.3, paddingRight: 10 }}>FICHA DE ATENCIÓN<br />TÉCNICA</p>
          </div>
          <table style={{ borderCollapse: "collapse", borderLeft: b }}>
            <tbody>
              {[
                ["Sede:", valor.sede || "Del Santa"],
                ["Fecha Inicio", formatearFecha(valor.fechaInicio)],
                ["Hora Inicio", valor.horaInicio],
                ["Fecha Término", formatearFecha(valor.fechaTermino)],
              ].map(([k, v], i) => (
                <tr key={k}>
                  <td style={{ borderBottom: i < 3 ? "1px solid #000" : undefined, borderRight: "1px solid #000", padding: "2px 4px" }}>{k}</td>
                  <td style={{ borderBottom: i < 3 ? "1px solid #000" : undefined, padding: "2px 4px", textAlign: "center", fontWeight: i === 0 ? 700 : 400 }}>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 210px", borderBottom: b }}>
          <div style={{ display: "flex", gap: 22, alignItems: "center", padding: "3px 8px" }}>
            <span>Tipo de llamada:</span>
            {TIPOS_LLAMADA.map((t) => (
              <span key={t.valor} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><Casilla marcada={valor.tipoLlamada === t.valor} />{t.etiqueta}</span>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderLeft: b }}>
            <span style={{ borderRight: "1px solid #000", padding: "2px 4px" }}>Hora Término</span>
            <span style={{ padding: "2px 4px", textAlign: "center" }}>{valor.horaTermino}</span>
          </div>
        </div>

        {/* Usuario */}
        <p style={{ textAlign: "center", fontWeight: 700, borderBottom: b }}>DATOS DEL USUARIO</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderBottom: b }}>
          <span style={{ padding: "4px 8px", borderRight: "1px solid #000" }}>Nombre: {valor.nombre}</span>
          <span style={{ padding: "4px 8px" }}>Dependencia: {valor.dependencia}</span>
        </div>
        <div style={{ padding: "4px 8px", borderBottom: b }}><strong>MOTIVO DE LA LLAMADA:</strong> {valor.motivo}</div>

        {/* Equipo y estado */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 260px", borderBottom: b }}>
          <div style={{ borderRight: b }}>
            <p style={{ textAlign: "center", fontWeight: 700, borderBottom: b }}>DATOS DEL EQUIPO</p>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ fontWeight: 700 }}>
                  <th style={{ textAlign: "left", padding: "3px 8px" }}>EQUIPO</th><th>MARCA</th><th>MODELO</th><th>SERIE</th>
                </tr>
              </thead>
              <tbody>
                {valor.equipos.map((e, i) => (
                  <tr key={i}>
                    <td style={{ padding: "2px 8px", whiteSpace: "nowrap" }}><span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><Casilla marcada={e.marcado} />{nombreEquipo(i)}</span></td>
                    <td style={{ padding: "2px 3px" }}><span style={lineaDato}>{e.marca}</span></td>
                    <td style={{ padding: "2px 3px" }}><span style={lineaDato}>{e.modelo}</span></td>
                    <td style={{ padding: "2px 3px" }}><span style={lineaDato}>{e.serie}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <p style={{ textAlign: "center", fontWeight: 700, borderBottom: b }}>ESTADO</p>
            <div style={{ padding: "4px 8px", display: "grid", gap: 5, borderBottom: b }}>
              {ESTADOS.map((s) => (
                <span key={s.valor} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><Casilla marcada={valor.estado === s.valor} />{s.etiqueta.toUpperCase()}</span>
              ))}
            </div>
            <div style={{ padding: "4px 8px", display: "grid", gap: 4 }}>
              <span>En caso de préstamo o cambio:</span>
              {([["MARCA", "marca"], ["MODELO", "modelo"], ["SERIE", "serie"], ["C.I", "ci"]] as const).map(([k, c]) => (
                <span key={c} style={{ display: "grid", gridTemplateColumns: "64px 10px 1fr" }}>{k}<span>:</span><span style={{ borderBottom: "1px solid #000" }}>{valor.prestamo[c]}</span></span>
              ))}
            </div>
          </div>
        </div>

        <div style={{ padding: "4px 8px", borderBottom: b, minHeight: 60 }}>
          <p>DETALLES DEL SERVICIO:</p>
          <p style={{ whiteSpace: "pre-wrap", borderBottom: "1px solid #000", minHeight: 36 }}>{valor.detalles}</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "110px 1fr", borderBottom: b }}>
          <span style={{ padding: "4px 8px", borderRight: b }}>OBSERVACIONES</span>
          <span style={{ padding: "4px 8px", whiteSpace: "pre-wrap" }}>{valor.observaciones}</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40, padding: "56px 40px 8px", fontSize: "7.5pt", textAlign: "center" }}>
          <div style={{ borderTop: "1px solid #000", paddingTop: 2 }}>Firma y Sello - Coordinador de informática</div>
          <div style={{ borderTop: "1px solid #000", paddingTop: 2 }}>Firma y Sello del Usuario<br />{valor.nombre}</div>
        </div>
      </div>

      <PieOficial meta={formato.meta} sistema={PIE_SGC.sistema} leyenda={PIE_SGC.leyenda} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-02-F04",
    revision: "02",
    nombre: "Ficha de atención técnica",
    anexo: "Anexo 6",
    momentoSugerido: "ATENCION",
    firmas: [
      { rol: "RESPONSABLE", etiqueta: "Coordinador de Informática" },
      { rol: "SOLICITANTE", etiqueta: "Usuario" },
    ],
    cabecera: { ...CABECERA_P_SIS_02, pagina: "12 de 12" },
    pie: "P-SIS-02-F04 Rev. 02",
  },
  schema,
  valoresIniciales: (ctx) => ({
    sede: "Del Santa",
    fechaInicio: hoyISO(ctx.fecha),
    horaInicio: horaActual(ctx.fecha),
    fechaTermino: "",
    horaTermino: "",
    tipoLlamada: undefined as unknown as Datos["tipoLlamada"],
    nombre: nombreCompleto(ctx.solicitud?.solicitante),
    dependencia: ctx.solicitud?.areaSolicitante ?? "",
    motivo: ctx.solicitud?.asunto ?? "",
    equipos: Array.from({ length: 7 }, () => ({ marcado: false, nombre: "", marca: "", modelo: "", serie: "" })),
    estado: undefined as unknown as Datos["estado"],
    prestamo: { marca: "", modelo: "", serie: "", ci: "" },
    detalles: "",
    observaciones: "",
  }),
  Formulario,
  Documento,
})

export default formato
