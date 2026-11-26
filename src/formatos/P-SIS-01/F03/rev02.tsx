import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, Casilla, HojaA4, PieOficial, TituloAnexo } from "../../base/documento"
import { Check, Opciones, Seccion, Texto, TextoLargo } from "../../base/campos"
import { err, formatearFecha, horaActual, hoyISO, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_01 } from "../comun"

/**
 * P-SIS-01 · Anexo 4 · Boleta de atención (P-SIS-01-F03 Rev. 02)
 * La llena quien atiende. El usuario firma la conformidad (paso 7.18).
 */

const INGRESOS = [
  { valor: "TELEFONICO", etiqueta: "Telefónico" },
  { valor: "CORREO", etiqueta: "Correo electrónico" },
  { valor: "ESCRITO", etiqueta: "Escrito" },
  { valor: "PERSONAL", etiqueta: "Personal" },
] as const

const SOFTWARE = [
  { clave: "sistemaOperativo", etiqueta: "Sistema operativo" },
  { clave: "configuracion", etiqueta: "Configuración" },
  { clave: "sij", etiqueta: "Sistema Integrado Judicial" },
] as const
const HARDWARE = [
  { clave: "cpu", etiqueta: "CPU" },
  { clave: "teclado", etiqueta: "Teclado" },
  { clave: "monitor", etiqueta: "Monitor" },
  { clave: "mouse", etiqueta: "Mouse" },
  { clave: "impresora", etiqueta: "Impresora" },
] as const

const schema = z
  .object({
    ingreso: z.enum(["TELEFONICO", "CORREO", "ESCRITO", "PERSONAL"], { message: "Indica cómo ingresó la solicitud." }),
    usuarioNombre: z.string().trim().min(3, "Escribe el nombre del usuario."),
    usuarioDependencia: z.string().trim().min(2, "Indica la dependencia."),
    equipo: z.object({ marca: z.string().max(60), modelo: z.string().max(60), serie: z.string().max(60), codPatrimonial: z.string().max(60) }),
    problemaReportado: z.string().trim().min(3, "Describe el problema reportado."),
    software: z.object({ sistemaOperativo: z.boolean(), configuracion: z.boolean(), sij: z.boolean(), otro: z.string().max(80) }),
    hardware: z.object({ cpu: z.boolean(), teclado: z.boolean(), monitor: z.boolean(), mouse: z.boolean(), impresora: z.boolean(), otro: z.string().max(80) }),
    descripcionServicio: z.string().trim().min(3, "Describe el servicio realizado."),
    causa: z.string().max(500),
    sugerencia: z.string().max(500),
    inicioFecha: z.string().min(1, "Indica la fecha de inicio."),
    inicioHora: z.string().min(1, "Indica la hora de inicio."),
    finFecha: z.string(),
    finHora: z.string(),
    atendidoPor: z.string().trim().min(3, "Indica quién atendió."),
  })
  .refine((v) => !v.finFecha || !v.finHora || `${v.finFecha}T${v.finHora}` >= `${v.inicioFecha}T${v.inicioHora}`, {
    message: "El fin no puede ser anterior al inicio.",
    path: ["finHora"],
  })

type Datos = z.infer<typeof schema>

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  return (
    <div className="grid gap-4">
      <Seccion titulo="Soporte informático">
        <Opciones etiqueta="Ingreso de la solicitud *" opciones={[...INGRESOS]} valor={valor.ingreso} soloLectura={soloLectura}
          error={err(errores, "ingreso")} onChange={(v) => set({ ingreso: v })} />
      </Seccion>

      <Seccion titulo="Datos del usuario y del equipo">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Nombre del usuario *" valor={valor.usuarioNombre} soloLectura={soloLectura} error={err(errores, "usuarioNombre")} onChange={(v) => set({ usuarioNombre: v })} />
          <Texto etiqueta="Dependencia *" valor={valor.usuarioDependencia} soloLectura={soloLectura} error={err(errores, "usuarioDependencia")} onChange={(v) => set({ usuarioDependencia: v })} />
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {(["marca", "modelo", "serie", "codPatrimonial"] as const).map((k) => (
            <Texto key={k} etiqueta={{ marca: "Marca", modelo: "Modelo", serie: "Serie", codPatrimonial: "Cód. patrimonial" }[k]}
              valor={valor.equipo[k]} soloLectura={soloLectura} maxLength={60} onChange={(v) => set({ equipo: { ...valor.equipo, [k]: v } })} />
          ))}
        </div>
        <TextoLargo etiqueta="Problema reportado *" valor={valor.problemaReportado} soloLectura={soloLectura} error={err(errores, "problemaReportado")} onChange={(v) => set({ problemaReportado: v })} />
      </Seccion>

      <Seccion titulo="Asistencia técnica realizada">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid content-start gap-2">
            <p className="text-xs font-bold text-brand-slate">Software</p>
            {SOFTWARE.map((s) => (
              <Check key={s.clave} etiqueta={s.etiqueta} marcado={valor.software[s.clave]} soloLectura={soloLectura}
                onChange={(m) => set({ software: { ...valor.software, [s.clave]: m } })} />
            ))}
            <Texto etiqueta="Otro" valor={valor.software.otro} soloLectura={soloLectura} maxLength={80} onChange={(v) => set({ software: { ...valor.software, otro: v } })} />
          </div>
          <div className="grid content-start gap-2">
            <p className="text-xs font-bold text-brand-slate">Hardware</p>
            {HARDWARE.map((h) => (
              <Check key={h.clave} etiqueta={h.etiqueta} marcado={valor.hardware[h.clave]} soloLectura={soloLectura}
                onChange={(m) => set({ hardware: { ...valor.hardware, [h.clave]: m } })} />
            ))}
            <Texto etiqueta="Otro" valor={valor.hardware.otro} soloLectura={soloLectura} maxLength={80} onChange={(v) => set({ hardware: { ...valor.hardware, otro: v } })} />
          </div>
        </div>
        <TextoLargo etiqueta="Descripción del servicio *" valor={valor.descripcionServicio} soloLectura={soloLectura} error={err(errores, "descripcionServicio")} onChange={(v) => set({ descripcionServicio: v })} />
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Causa" valor={valor.causa} soloLectura={soloLectura} maxLength={500} onChange={(v) => set({ causa: v })} />
          <Texto etiqueta="Sugerencia" valor={valor.sugerencia} soloLectura={soloLectura} maxLength={500} onChange={(v) => set({ sugerencia: v })} />
        </div>
      </Seccion>

      <Seccion titulo="Tiempo de atención">
        <div className="grid gap-4 md:grid-cols-4">
          <Texto etiqueta="Inicio · fecha *" tipo="date" valor={valor.inicioFecha} soloLectura={soloLectura} error={err(errores, "inicioFecha")} onChange={(v) => set({ inicioFecha: v })} />
          <Texto etiqueta="Inicio · hora *" tipo="time" valor={valor.inicioHora} soloLectura={soloLectura} error={err(errores, "inicioHora")} onChange={(v) => set({ inicioHora: v })} />
          <Texto etiqueta="Fin · fecha" tipo="date" valor={valor.finFecha} soloLectura={soloLectura} onChange={(v) => set({ finFecha: v })} />
          <Texto etiqueta="Fin · hora" tipo="time" valor={valor.finHora} soloLectura={soloLectura} error={err(errores, "finHora")} onChange={(v) => set({ finHora: v })} />
        </div>
        <Texto etiqueta="Atendido por *" valor={valor.atendidoPor} soloLectura={soloLectura} error={err(errores, "atendidoPor")} onChange={(v) => set({ atendidoPor: v })} />
      </Seccion>
    </div>
  )
}

const caja = { border: "1.5px solid #000", padding: "5px 8px" }
const titulo = { fontWeight: 700, fontSize: "9pt", marginTop: 8, marginBottom: 3, borderBottom: "1.5px solid #000" }
const lineaTexto = { borderBottom: "1px solid #000", minHeight: "1.4em", padding: "0 4px" }

function Documento({ valor }: PropsDocumento<Datos>) {
  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo Nº 04" titulo="" />

      <div style={{ ...caja, borderRadius: 8, display: "flex", alignItems: "center", gap: 18, marginBottom: 8 }}>
        <img src="/formatos/isotipo-pj.png" alt="" style={{ width: 54 }} />
        <div style={{ flex: 1, textAlign: "center", fontWeight: 700, fontSize: "11pt", lineHeight: 1.7 }}>
          CORTE SUPERIOR DE JUSTICIA DEL SANTA<br />OFICINA DE INFORMATICA
        </div>
      </div>
      <p style={{ textAlign: "center", fontWeight: 700, margin: "6px 0" }}>BOLETA DE ATENCIÓN</p>

      <p style={titulo}>SOPORTE INFORMATICO</p>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: "8pt" }}>
        <strong style={{ flex: 1 }}>INGRESO DE LA SOLICITUD</strong>
        {INGRESOS.map((i) => (
          <span key={i.valor} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{i.etiqueta} <Casilla marcada={valor.ingreso === i.valor} /></span>
        ))}
      </div>

      <p style={titulo}>DATOS DEL USUARIO</p>
      <div style={caja}>
        <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: "4px 8px", fontWeight: 700, fontSize: "8.5pt" }}>
          <span>NOMBRE DEL USUARIO</span><span style={{ ...caja, borderWidth: 1, fontWeight: 400 }}>{valor.usuarioNombre}</span>
          <span>DEPENDENCIA</span><span style={{ ...caja, borderWidth: 1, fontWeight: 400 }}>{valor.usuarioDependencia}</span>
        </div>
      </div>

      <p style={titulo}>DATOS DEL EQUIPO</p>
      <div style={{ ...caja, display: "flex", gap: 6, alignItems: "center", fontWeight: 700, fontSize: "8pt" }}>
        {(["marca", "modelo", "serie", "codPatrimonial"] as const).map((k) => (
          <span key={k} style={{ display: "flex", alignItems: "center", gap: 4, flex: 1 }}>
            {{ marca: "MARCA", modelo: "MODELO", serie: "SERIE", codPatrimonial: "COD. PATRIMONIAL" }[k]}
            <span style={{ border: "1px solid #000", flex: 1, minHeight: 16, padding: "0 3px", fontWeight: 400 }}>{valor.equipo[k]}</span>
          </span>
        ))}
      </div>

      <p style={titulo}>PROBLEMA REPORTADO</p>
      <div style={{ ...caja, minHeight: 44, whiteSpace: "pre-wrap" }}>{valor.problemaReportado}</div>

      <p style={titulo}>ASISTENCIA TÉCNICA REALIZADA</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, fontSize: "8pt" }}>
        <div style={caja}>
          <p style={{ fontWeight: 700, borderBottom: "1px solid #000", marginBottom: 4 }}>SOFTWARE</p>
          {SOFTWARE.map((s) => (
            <p key={s.clave} style={{ display: "flex", alignItems: "center", gap: 6 }}><Casilla marcada={valor.software[s.clave]} size={11} /> {s.etiqueta}</p>
          ))}
          <p style={{ display: "flex", alignItems: "center", gap: 6 }}><Casilla marcada={!!valor.software.otro} size={11} /> <span style={lineaTexto}>{valor.software.otro}</span></p>
        </div>
        <div style={caja}>
          <p style={{ fontWeight: 700, borderBottom: "1px solid #000", marginBottom: 4 }}>HARDWARE</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
            {HARDWARE.map((h) => (
              <p key={h.clave} style={{ display: "flex", alignItems: "center", gap: 6 }}><Casilla marcada={valor.hardware[h.clave]} size={11} /> {h.etiqueta.toUpperCase()}</p>
            ))}
            <p style={{ display: "flex", alignItems: "center", gap: 6 }}><Casilla marcada={!!valor.hardware.otro} size={11} /> <span style={lineaTexto}>{valor.hardware.otro}</span></p>
          </div>
        </div>
      </div>

      <p style={titulo}>DESCRIPCION DEL SERVICIO</p>
      <div style={{ ...caja, minHeight: 44, whiteSpace: "pre-wrap" }}>{valor.descripcionServicio}</div>

      <p style={{ display: "flex", gap: 8, marginTop: 8 }}><strong style={{ fontSize: "8.5pt" }}>CAUSA</strong><span style={{ ...lineaTexto, flex: 1 }}>{valor.causa}</span></p>
      <p style={{ display: "flex", gap: 8, marginTop: 6 }}><strong style={{ fontSize: "8.5pt" }}>SUGERENCIA</strong><span style={{ ...lineaTexto, flex: 1 }}>{valor.sugerencia}</span></p>

      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 18, marginTop: 12, fontSize: "8pt" }}>
        <div style={caja}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th></th><th style={{ fontWeight: 700 }}>FECHA</th><th style={{ fontWeight: 700 }}>HORA</th></tr></thead>
            <tbody>
              <tr><td style={{ fontWeight: 700 }}>INICIO</td><td style={{ border: "1px solid #000", textAlign: "center" }}>{formatearFecha(valor.inicioFecha)}</td><td style={{ border: "1px solid #000", textAlign: "center" }}>{valor.inicioHora}</td></tr>
              <tr><td style={{ fontWeight: 700 }}>FIN</td><td style={{ border: "1px solid #000", textAlign: "center" }}>{formatearFecha(valor.finFecha)}</td><td style={{ border: "1px solid #000", textAlign: "center" }}>{valor.finHora}</td></tr>
            </tbody>
          </table>
          <p style={{ display: "flex", gap: 6, marginTop: 8 }}><strong>ATENDIDO POR</strong><span style={{ ...lineaTexto, flex: 1 }}>{valor.atendidoPor}</span></p>
        </div>
        <div style={{ ...caja, display: "flex", alignItems: "flex-end", minHeight: 80 }}>
          <strong>FIRMA Y SELLO DEL USUARIO</strong>
        </div>
      </div>

      <PieOficial meta={formato.meta} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-01-F03",
    revision: "02",
    nombre: "Boleta de atención",
    anexo: "Anexo 4",
    momentoSugerido: "ATENCION",
    firmas: [{ rol: "INGENIERO", etiqueta: "Atendido por" }, { rol: "SOLICITANTE", etiqueta: "Firma y sello del usuario" }],
    cabecera: { ...CABECERA_P_SIS_01, pagina: "9 de 12" },
    pie: "P-SIS-01-F03. Rev. 02",
  },
  schema,
  valoresIniciales: (ctx) => ({
    ingreso: "PERSONAL",
    usuarioNombre: nombreCompleto(ctx.solicitud?.solicitante),
    usuarioDependencia: ctx.solicitud?.areaSolicitante ?? "",
    equipo: { marca: "", modelo: "", serie: "", codPatrimonial: "" },
    problemaReportado: ctx.solicitud?.descripcion ?? "",
    software: { sistemaOperativo: false, configuracion: false, sij: false, otro: "" },
    hardware: { cpu: false, teclado: false, monitor: false, mouse: false, impresora: false, otro: "" },
    descripcionServicio: "",
    causa: "",
    sugerencia: "",
    inicioFecha: hoyISO(ctx.fecha),
    inicioHora: horaActual(ctx.fecha),
    finFecha: "",
    finHora: "",
    atendidoPor: nombreCompleto(ctx.usuario),
  }),
  Formulario,
  Documento,
})

export default formato
