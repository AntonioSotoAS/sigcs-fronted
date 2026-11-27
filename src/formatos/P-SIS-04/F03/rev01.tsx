import { z } from "zod"
import { Trash2Icon } from "lucide-react"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, Casilla, HojaA4, Linea, PieOficial, TituloAnexo } from "../../base/documento"
import { Check, Opciones, Seccion, Texto, TextoLargo } from "../../base/campos"
import { alternar, celda, celdaCabecera, err, formatearFecha, hoyISO, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_04, PIE_SGC_04 } from "../comun"

/**
 * P-SIS-04 · Anexo 06 · Acta/registro de entrega y asignación de equipo informático
 * (el papel no trae código de formato; se identifica como P-SIS-04-F03).
 * Firman soporte técnico (entrega) y el usuario o área usuaria (recibe).
 */

const ESTADOS = [
  { valor: "NUEVO", etiqueta: "Nuevo" },
  { valor: "OPERATIVO", etiqueta: "Operativo" },
  { valor: "REASIGNADO", etiqueta: "Reasignado" },
  { valor: "REEMPLAZADO", etiqueta: "Reemplazado" },
] as const
type Estado = (typeof ESTADOS)[number]["valor"]
const CHECKLIST = [
  "Enciende correctamente",
  "SO Operativo",
  "Aplicaciones instaladas",
  "Conectividad verificada",
  "Periféricos verificados",
  "Registrado en inventario",
] as const

const equipo = z.object({
  equipo: z.string().trim().min(1, "Indica el equipo."),
  marca: z.string().max(100),
  modelo: z.string().max(100),
  serie: z.string().max(100),
  inventario: z.string().max(100),
  so: z.string().max(100),
  estado: z.enum(["NUEVO", "OPERATIVO", "REASIGNADO", "REEMPLAZADO"], { message: "Indica el estado del equipo." }),
  checklist: z.array(z.string()),
})
type Equipo = z.infer<typeof equipo>

const schema = z.object({
  fecha: z.string().min(1, "Indica la fecha."),
  dependencia: z.string().trim().min(2, "Indica la dependencia."),
  usuario: z.string().trim().min(3, "Indica el usuario."),
  cargo: z.string().max(150),
  equipos: z.array(equipo).min(1, "Agrega al menos un equipo.").max(20),
  observaciones: z.string().max(3000),
  nombreSoporte: z.string().trim().min(3, "Indica el servidor de soporte técnico."),
})
type Datos = z.infer<typeof schema>

const equipoVacio = (): Equipo => ({
  equipo: "", marca: "", modelo: "", serie: "", inventario: "", so: "",
  estado: undefined as unknown as Estado, checklist: [],
})

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  const setEq = (i: number, c: Partial<Equipo>) => set({ equipos: valor.equipos.map((e, j) => (j === i ? { ...e, ...c } : e)) })
  return (
    <div className="grid gap-4">
      <Seccion titulo="Datos de la entrega">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Fecha *" tipo="date" valor={valor.fecha} soloLectura={soloLectura} error={err(errores, "fecha")} onChange={(v) => set({ fecha: v })} />
          <Texto etiqueta="Dependencia *" valor={valor.dependencia} soloLectura={soloLectura} error={err(errores, "dependencia")} onChange={(v) => set({ dependencia: v })} />
          <Texto etiqueta="Usuario *" valor={valor.usuario} soloLectura={soloLectura} error={err(errores, "usuario")} onChange={(v) => set({ usuario: v })} />
          <Texto etiqueta="Cargo" valor={valor.cargo} soloLectura={soloLectura} onChange={(v) => set({ cargo: v })} />
        </div>
      </Seccion>

      <Seccion titulo="Equipos entregados" descripcion="Un bloque por equipo, con su estado y el checklist de verificación.">
        {valor.equipos.map((e, i) => {
          const pre = `equipos.${i}`
          return (
            <div key={i} className="grid gap-3 rounded-[12px] border border-border p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-brand-ink">Equipo {i + 1}</p>
                {!soloLectura && valor.equipos.length > 1 && (
                  <button type="button" aria-label={`Quitar equipo ${i + 1}`} className="rounded-md p-1 text-brand-slate hover:bg-red-50 hover:text-destructive"
                    onClick={() => set({ equipos: valor.equipos.filter((_, j) => j !== i) })}>
                    <Trash2Icon className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <Texto etiqueta="Equipo *" valor={e.equipo} soloLectura={soloLectura} placeholder="Ej. Computadora de escritorio" error={err(errores, `${pre}.equipo`)} onChange={(v) => setEq(i, { equipo: v })} />
                <Texto etiqueta="Marca" valor={e.marca} soloLectura={soloLectura} onChange={(v) => setEq(i, { marca: v })} />
                <Texto etiqueta="Modelo" valor={e.modelo} soloLectura={soloLectura} onChange={(v) => setEq(i, { modelo: v })} />
                <Texto etiqueta="N° de serie" valor={e.serie} soloLectura={soloLectura} onChange={(v) => setEq(i, { serie: v })} />
                <Texto etiqueta="Código de inventario" valor={e.inventario} soloLectura={soloLectura} onChange={(v) => setEq(i, { inventario: v })} />
                <Texto etiqueta="Sistema operativo" valor={e.so} soloLectura={soloLectura} placeholder="Ej. Windows 11 Pro" onChange={(v) => setEq(i, { so: v })} />
              </div>
              <Opciones<Estado> etiqueta="Estado del equipo *" opciones={[...ESTADOS]} valor={e.estado} soloLectura={soloLectura}
                error={err(errores, `${pre}.estado`)} onChange={(v) => setEq(i, { estado: v })} />
              <div className="grid gap-2">
                <div className="flex items-center gap-3">
                  <p className="text-[0.84rem] font-[650] text-brand-ink">Checklist</p>
                  {!soloLectura && (
                    <button type="button" className="text-xs font-semibold text-brand-red hover:underline" onClick={() => setEq(i, { checklist: [...CHECKLIST] })}>Marcar todo</button>
                  )}
                </div>
                <div className="grid gap-2 md:grid-cols-3">
                  {CHECKLIST.map((c) => (
                    <Check key={c} etiqueta={c} marcado={e.checklist.includes(c)} soloLectura={soloLectura} onChange={(m) => setEq(i, { checklist: alternar(e.checklist, c, m) })} />
                  ))}
                </div>
              </div>
            </div>
          )
        })}
        {err(errores, "equipos") && <p className="text-xs text-destructive">{err(errores, "equipos")}</p>}
        {!soloLectura && valor.equipos.length < 20 && (
          <button type="button" className="justify-self-start rounded-[10px] border border-border bg-white px-3 py-1.5 text-sm font-semibold text-brand-red hover:bg-[#FDF3F1]"
            onClick={() => set({ equipos: [...valor.equipos, equipoVacio()] })}>
            + Agregar equipo
          </button>
        )}
      </Seccion>

      <Seccion titulo="Cierre">
        <TextoLargo etiqueta="Observaciones" valor={valor.observaciones} soloLectura={soloLectura} onChange={(v) => set({ observaciones: v })} />
        <Texto etiqueta="Servidor encargado del soporte técnico *" valor={valor.nombreSoporte} soloLectura={soloLectura} error={err(errores, "nombreSoporte")} onChange={(v) => set({ nombreSoporte: v })} />
      </Seccion>
    </div>
  )
}

function Documento({ valor }: PropsDocumento<Datos>) {
  const filas: (Equipo | null)[] = [...valor.equipos]
  while (filas.length < 3) filas.push(null)
  const lista = (texto: string, marcada: boolean) => (
    <p key={texto} style={{ display: "flex", gap: 4, alignItems: "center", whiteSpace: "nowrap" }}><Casilla marcada={marcada} size={10} /> {texto}</p>
  )
  return (
    <HojaA4 orientacion="horizontal">
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 06" titulo="Formato de acta/registro de entrega y asignación de equipo informático en la Corte Superior de Justicia del Santa" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 30px", marginBottom: 14 }}>
        <p><strong style={{ display: "inline-block", width: 90 }}>Fecha</strong><Linea minWidth={120}>{formatearFecha(valor.fecha)}</Linea></p>
        <p><strong style={{ display: "inline-block", width: 100 }}>Dependencia</strong><Linea minWidth={280}>{valor.dependencia}</Linea></p>
        <p><strong style={{ display: "inline-block", width: 90 }}>Usuario</strong><Linea minWidth={240}>{valor.usuario}</Linea></p>
        <p><strong style={{ display: "inline-block", width: 100 }}>Cargo</strong><Linea minWidth={280}>{valor.cargo}</Linea></p>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8pt" }}>
        <thead>
          <tr>
            {["N°", "Equipo", "Marca", "Modelo", "N° Serie", "Cod. Inv.", "SO", "Estado del Equipo", "Checklist"].map((t) => (
              <th key={t} style={celdaCabecera}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i}>
              <td style={{ ...celda, textAlign: "center", width: 26 }}>{f ? i + 1 : ""}</td>
              <td style={celda}>{f?.equipo}</td>
              <td style={celda}>{f?.marca}</td>
              <td style={celda}>{f?.modelo}</td>
              <td style={celda}>{f?.serie}</td>
              <td style={celda}>{f?.inventario}</td>
              <td style={celda}>{f?.so}</td>
              <td style={{ ...celda, verticalAlign: "middle", width: 100 }}>{ESTADOS.map((e) => lista(e.etiqueta, f?.estado === e.valor))}</td>
              <td style={{ ...celda, width: 130 }}>{CHECKLIST.map((c) => lista(c, !!f?.checklist.includes(c)))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p style={{ fontWeight: 700, marginTop: 14 }}>Observaciones</p>
      <p style={{ borderBottom: "1px solid #000", minHeight: 18, whiteSpace: "pre-wrap" }}>{valor.observaciones}</p>

      <p style={{ marginTop: 12, fontSize: "9pt" }}>
        Se deja constancia formal de la entrega y recepción del equipamiento informático detallado, el cual se encuentra en óptimas condiciones operativas para el normal desarrollo de las funciones asignadas.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 60, marginTop: 22 }}>
        <div>
          <p style={{ textAlign: "center", fontWeight: 700 }}>Servidor encargado del Soporte Técnico</p>
          <p style={{ marginTop: 10 }}>Nombre: <Linea minWidth={270}>{valor.nombreSoporte}</Linea></p>
          <p style={{ marginTop: 10 }}>Firma:</p>
        </div>
        <div>
          <p style={{ textAlign: "center", fontWeight: 700 }}>Usuario / Área usuaria</p>
          <p style={{ marginTop: 10 }}>Nombre: <Linea minWidth={270}>{valor.usuario}</Linea></p>
          <p style={{ marginTop: 10 }}>Firma:</p>
        </div>
      </div>
      <PieOficial meta={formato.meta} sistema={PIE_SGC_04.sistema} leyenda={PIE_SGC_04.leyenda} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-04-F03",
    revision: "01",
    nombre: "Acta de entrega y asignación de equipo informático",
    anexo: "Anexo 6",
    momentoSugerido: "ATENCION",
    orientacion: "horizontal",
    firmas: [
      { rol: "INGENIERO", etiqueta: "Servidor encargado del soporte técnico" },
      { rol: "SOLICITANTE", etiqueta: "Usuario / Área usuaria" },
    ],
    cabecera: { ...CABECERA_P_SIS_04, pagina: "14 de 16" },
  },
  schema,
  valoresIniciales: (ctx) => ({
    fecha: hoyISO(ctx.fecha),
    dependencia: ctx.solicitud?.areaSolicitante ?? "",
    usuario: nombreCompleto(ctx.solicitud?.solicitante),
    cargo: "",
    equipos: [equipoVacio()],
    observaciones: "",
    nombreSoporte: nombreCompleto(ctx.usuario),
  }),
  Formulario,
  Documento,
})

export default formato
