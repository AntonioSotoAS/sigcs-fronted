import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, Casilla, HojaA4, Linea, PieOficial, TituloAnexo } from "../../base/documento"
import { Check, Opciones, Seccion, Texto, TextoLargo } from "../../base/campos"
import { alternar, err, formatearFecha, hoyISO, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_03, PIE_SGC_03 } from "../comun"

/**
 * P-SIS-03 · Anexo 07 · Registro de restauración de base de datos
 * (el papel no trae código de formato; se identifica como P-SIS-03-F05).
 * Firman digitalmente el responsable técnico y el responsable de Informática.
 * La conformidad del área usuaria ("cuando corresponda") queda en el impreso.
 */

const MOTIVOS = [
  "Pérdida de información",
  "Corrupción de información",
  "Indisponibilidad del sistema",
  "Prueba autorizada",
  "Solicitud del área usuaria",
] as const
const VERIFICACIONES = ["Información disponible", "Sistema operativo", "Información validada", "Área usuaria notificada"] as const
type Resultado = "SATISFACTORIA" | "NO_SATISFACTORIA"
const RESULTADOS = [
  { valor: "SATISFACTORIA" as const, etiqueta: "Restauración satisfactoria" },
  { valor: "NO_SATISFACTORIA" as const, etiqueta: "Restauración no satisfactoria" },
]

const schema = z
  .object({
    fecha: z.string().min(1, "Indica la fecha."),
    sistema: z.string().trim().min(1, "Indica el sistema."),
    baseDatos: z.string().trim().min(1, "Indica la base de datos."),
    motivos: z.array(z.string()),
    motivoOtro: z.string().max(200),
    copiaUtilizada: z.string().trim().min(1, "Indica la copia de seguridad utilizada."),
    fechaCopia: z.string().min(1, "Indica la fecha de la copia."),
    responsable: z.string().trim().min(3, "Indica el responsable de la restauración."),
    descripcion: z.string().trim().min(3, "Describe el incidente o la solicitud.").max(3000),
    resultado: z.enum(["SATISFACTORIA", "NO_SATISFACTORIA"], { message: "Indica el resultado." }),
    verificaciones: z.array(z.string()),
    observaciones: z.string().max(2000),
    nombreInformatica: z.string().max(150),
    nombreUsuario: z.string().max(150),
  })
  .refine((v) => v.motivos.length > 0 || v.motivoOtro.trim() !== "", { message: "Marca el motivo de la restauración.", path: ["motivos"] })

type Datos = z.infer<typeof schema>

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  return (
    <div className="grid gap-4">
      <Seccion titulo="Datos de la restauración">
        <div className="grid gap-4 md:grid-cols-3">
          <Texto etiqueta="Fecha *" tipo="date" valor={valor.fecha} soloLectura={soloLectura} error={err(errores, "fecha")} onChange={(v) => set({ fecha: v })} />
          <Texto etiqueta="Sistema / aplicación *" valor={valor.sistema} soloLectura={soloLectura} error={err(errores, "sistema")} onChange={(v) => set({ sistema: v })} />
          <Texto etiqueta="Base de datos *" valor={valor.baseDatos} soloLectura={soloLectura} error={err(errores, "baseDatos")} onChange={(v) => set({ baseDatos: v })} />
        </div>
      </Seccion>

      <Seccion titulo="Motivo de la restauración *">
        <div className="grid gap-2 md:grid-cols-2">
          {MOTIVOS.map((m) => (
            <Check key={m} etiqueta={m} marcado={valor.motivos.includes(m)} soloLectura={soloLectura}
              onChange={(x) => set({ motivos: alternar(valor.motivos, m, x) })} />
          ))}
          <Texto etiqueta="Otro" valor={valor.motivoOtro} soloLectura={soloLectura} onChange={(v) => set({ motivoOtro: v })} />
        </div>
        {err(errores, "motivos") && <p className="text-xs text-destructive">{err(errores, "motivos")}</p>}
      </Seccion>

      <Seccion titulo="Copia utilizada">
        <div className="grid gap-4 md:grid-cols-3">
          <Texto etiqueta="Copia de seguridad utilizada *" className="md:col-span-2" valor={valor.copiaUtilizada} soloLectura={soloLectura} error={err(errores, "copiaUtilizada")} onChange={(v) => set({ copiaUtilizada: v })} />
          <Texto etiqueta="Fecha de la copia *" tipo="date" valor={valor.fechaCopia} soloLectura={soloLectura} error={err(errores, "fechaCopia")} onChange={(v) => set({ fechaCopia: v })} />
          <Texto etiqueta="Responsable de la restauración *" className="md:col-span-3" valor={valor.responsable} soloLectura={soloLectura} error={err(errores, "responsable")} onChange={(v) => set({ responsable: v })} />
        </div>
        <TextoLargo etiqueta="Descripción del incidente o solicitud *" valor={valor.descripcion} soloLectura={soloLectura} error={err(errores, "descripcion")} onChange={(v) => set({ descripcion: v })} />
      </Seccion>

      <Seccion titulo="Resultado y verificación posterior">
        <Opciones<Resultado> etiqueta="Resultado *" opciones={RESULTADOS} valor={valor.resultado} soloLectura={soloLectura}
          error={err(errores, "resultado")} onChange={(v) => set({ resultado: v })} />
        <div className="grid gap-2 md:grid-cols-2">
          {VERIFICACIONES.map((m) => (
            <Check key={m} etiqueta={m} marcado={valor.verificaciones.includes(m)} soloLectura={soloLectura}
              onChange={(x) => set({ verificaciones: alternar(valor.verificaciones, m, x) })} />
          ))}
        </div>
        <TextoLargo etiqueta="Observaciones" valor={valor.observaciones} soloLectura={soloLectura} onChange={(v) => set({ observaciones: v })} />
      </Seccion>

      <Seccion titulo="Responsables" descripcion="Firman digitalmente el responsable técnico y el de Informática. La conformidad del área usuaria, cuando corresponda, se firma en el impreso.">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Responsable de Informática" valor={valor.nombreInformatica} soloLectura={soloLectura} onChange={(v) => set({ nombreInformatica: v })} />
          <Texto etiqueta="Conformidad del área usuaria (cuando corresponda)" valor={valor.nombreUsuario} soloLectura={soloLectura} onChange={(v) => set({ nombreUsuario: v })} />
        </div>
      </Seccion>
    </div>
  )
}

const linea = { borderBottom: "1px solid #000", minHeight: 18, whiteSpace: "pre-wrap" as const }

function Documento({ valor }: PropsDocumento<Datos>) {
  const op = (marcada: boolean, texto: React.ReactNode) => (
    <p style={{ display: "flex", gap: 6, alignItems: "center", margin: "2px 0" }}><Casilla marcada={marcada} size={12} /> {texto}</p>
  )
  const firma = (titulo: string, nombre: string) => (
    <div style={{ marginTop: 14 }}>
      <p style={{ fontWeight: 700 }}>{titulo}</p>
      <p style={{ marginTop: 6 }}>Nombre: <Linea minWidth={260}>{nombre}</Linea></p>
      <p style={{ marginTop: 6 }}>Firma: <Linea minWidth={270} /></p>
    </div>
  )
  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo 07" titulo="Registro de restauración de base de datos" />
      <div style={{ padding: "0 6mm" }}>
        <p><strong>Fecha:</strong> <Linea minWidth={110}>{formatearFecha(valor.fecha)}</Linea></p>
        <p style={{ marginTop: 6 }}><strong>Sistema / Aplicación:</strong> <Linea minWidth={280}>{valor.sistema}</Linea></p>
        <p style={{ marginTop: 6 }}><strong>Base de Datos:</strong> <Linea minWidth={320}>{valor.baseDatos}</Linea></p>

        <p style={{ fontWeight: 700, marginTop: 12 }}>Motivo de la restauración:</p>
        {MOTIVOS.map((m) => <div key={m}>{op(valor.motivos.includes(m), m)}</div>)}
        {op(valor.motivoOtro.trim() !== "", <>Otro: <Linea minWidth={240}>{valor.motivoOtro}</Linea></>)}

        <p style={{ marginTop: 10 }}><strong>Copia de seguridad utilizada:</strong> <Linea minWidth={330}>{valor.copiaUtilizada}</Linea></p>
        <p style={{ marginTop: 6 }}><strong>Fecha de la copia:</strong> <Linea minWidth={110}>{formatearFecha(valor.fechaCopia)}</Linea></p>
        <p style={{ marginTop: 6 }}><strong>Responsable de la restauración:</strong> <Linea minWidth={300}>{valor.responsable}</Linea></p>

        <p style={{ fontWeight: 700, marginTop: 12 }}>Descripción del incidente o solicitud</p>
        <p style={linea}>{valor.descripcion}</p>
        <p style={linea} />

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 12 }}>
          <div>
            <p style={{ fontWeight: 700 }}>Resultado</p>
            {RESULTADOS.map((r) => <div key={r.valor}>{op(valor.resultado === r.valor, r.etiqueta)}</div>)}
          </div>
          <div>
            <p style={{ fontWeight: 700 }}>Verificación posterior</p>
            {VERIFICACIONES.map((m) => <div key={m}>{op(valor.verificaciones.includes(m), m)}</div>)}
          </div>
        </div>

        <p style={{ fontWeight: 700, marginTop: 12 }}>Observaciones:</p>
        <p style={linea}>{valor.observaciones}</p>
        <p style={linea} />

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 24 }}>
          {firma("Responsable técnico", valor.responsable)}
          {firma("Responsable de Informática", valor.nombreInformatica)}
          {firma("Conformidad del Área Usuaria, cuando corresponda", valor.nombreUsuario)}
        </div>
      </div>
      <PieOficial meta={formato.meta} sistema={PIE_SGC_03.sistema} leyenda={PIE_SGC_03.leyenda} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-03-F05",
    revision: "01",
    nombre: "Registro de restauración de base de datos",
    anexo: "Anexo 7",
    momentoSugerido: "INTERNO",
    firmas: [
      { rol: "INGENIERO", etiqueta: "Responsable técnico" },
      { rol: "RESPONSABLE", etiqueta: "Responsable de Informática" },
    ],
    cabecera: { ...CABECERA_P_SIS_03, pagina: "15 de 16" },
  },
  schema,
  valoresIniciales: (ctx) => ({
    fecha: hoyISO(ctx.fecha),
    sistema: "",
    baseDatos: "",
    motivos: ctx.solicitud ? ["Solicitud del área usuaria"] : [],
    motivoOtro: "",
    copiaUtilizada: "",
    fechaCopia: "",
    responsable: nombreCompleto(ctx.usuario),
    descripcion: ctx.solicitud?.descripcion ?? "",
    resultado: undefined as unknown as Datos["resultado"],
    verificaciones: [],
    observaciones: "",
    nombreInformatica: "",
    nombreUsuario: nombreCompleto(ctx.solicitud?.solicitante),
  }),
  Formulario,
  Documento,
})

export default formato
