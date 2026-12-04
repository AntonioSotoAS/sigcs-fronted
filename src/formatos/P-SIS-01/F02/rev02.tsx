import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, Casilla, HojaA4, Linea, PieOficial, TituloAnexo } from "../../base/documento"
import { Check, Seccion, Texto } from "../../base/campos"
import { alternar, err, formatearFecha, hoyISO, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_01 } from "../comun"

/**
 * P-SIS-01 · Anexo 3 · Formato de solicitud de atención (P-SIS-01-F02 Rev. 02)
 * Lo llena el solicitante al registrar la solicitud.
 */

const GRUPOS = {
  sistema: { titulo: "Sistema", opciones: ["Creación de usuario", "Reactivación de usuario", "Modificación de usuario"] },
  redes: { titulo: "Redes", opciones: ["Correo electrónico", "Cableado", "Telefonía"] },
  soporte: { titulo: "Soporte", opciones: ["Reparación", "Mantenimiento", "Adquisición"] },
} as const
type Grupo = keyof typeof GRUPOS

const schema = z
  .object({
    fecha: z.string().min(1, "Indica la fecha."),
    asunto: z.object({
      sistema: z.array(z.string()),
      sistemaOtro: z.string().max(100),
      redes: z.array(z.string()),
      redesOtro: z.string().max(100),
      soporte: z.array(z.string()),
      soporteOtro: z.string().max(100),
    }),
    apellidosNombres: z.string().trim().min(3, "Escribe los apellidos y nombres."),
    documentoIdentidad: z.string().trim().regex(/^\d{8}$/, "El DNI debe tener 8 dígitos."),
    escalafon: z.string().max(50),
    dependencia: z.string().trim().min(2, "Indica la dependencia."),
    perfilUsuario: z.string().max(100),
  })
  .refine(
    (v) => (["sistema", "redes", "soporte"] as Grupo[]).some((g) => v.asunto[g].length > 0 || v.asunto[`${g}Otro`].trim() !== ""),
    { message: "Marca al menos un asunto.", path: ["asunto"] },
  )

type Datos = z.infer<typeof schema>

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (cambios: Partial<Datos>) => onChange({ ...valor, ...cambios })
  const setAsunto = (cambios: Partial<Datos["asunto"]>) => set({ asunto: { ...valor.asunto, ...cambios } })

  return (
    <div className="grid gap-4">
      <Seccion titulo="Asunto" descripcion="Marca lo que necesitas. Puedes marcar varias opciones.">
        <div className="grid gap-3 md:grid-cols-3">
          {(Object.keys(GRUPOS) as Grupo[]).map((g) => (
            <div key={g} className="grid content-start gap-2">
              <p className="text-xs font-bold text-brand-slate">{GRUPOS[g].titulo}</p>
              {GRUPOS[g].opciones.map((o) => (
                <Check key={o} etiqueta={o} soloLectura={soloLectura} marcado={valor.asunto[g].includes(o)}
                  onChange={(m) => setAsunto({ [g]: alternar(valor.asunto[g], o, m) } as Partial<Datos["asunto"]>)} />
              ))}
              <Texto etiqueta="Otro" valor={valor.asunto[`${g}Otro`]} soloLectura={soloLectura} maxLength={100}
                onChange={(v) => setAsunto({ [`${g}Otro`]: v } as Partial<Datos["asunto"]>)} />
            </div>
          ))}
        </div>
        {err(errores, "asunto") && <p className="text-xs text-destructive">{err(errores, "asunto")}</p>}
      </Seccion>

      {/* Personal a atender: se autocompleta con los datos del usuario; solo aparece si falta algún dato */}
      {(["apellidosNombres", "documentoIdentidad", "dependencia", "fecha"] as const).some((k) => err(errores, k)) && (
      <Seccion titulo="Personal a atender" descripcion="Datos de la persona para quien se solicita la atención. Se completan con tus datos; cámbialos si es otra persona.">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Apellidos y nombres *" valor={valor.apellidosNombres} soloLectura={soloLectura}
            error={err(errores, "apellidosNombres")} onChange={(v) => set({ apellidosNombres: v })} />
          <Texto etiqueta="Documento de identidad *" valor={valor.documentoIdentidad} soloLectura={soloLectura} maxLength={8}
            error={err(errores, "documentoIdentidad")} onChange={(v) => set({ documentoIdentidad: v.replace(/\D/g, "") })} />
          <Texto etiqueta="Escalafón" valor={valor.escalafon} soloLectura={soloLectura} onChange={(v) => set({ escalafon: v })} />
          <Texto etiqueta="Dependencia *" valor={valor.dependencia} soloLectura={soloLectura}
            error={err(errores, "dependencia")} onChange={(v) => set({ dependencia: v })} />
          <Texto etiqueta="Perfil de usuario" valor={valor.perfilUsuario} soloLectura={soloLectura} placeholder="Ej. Asistente judicial"
            onChange={(v) => set({ perfilUsuario: v })} />
          <Texto etiqueta="Fecha" tipo="date" valor={valor.fecha} soloLectura={soloLectura}
            error={err(errores, "fecha")} onChange={(v) => set({ fecha: v })} />
        </div>
      </Seccion>
      )}
    </div>
  )
}

function Documento({ valor }: PropsDocumento<Datos>) {
  const fila = (etiqueta: string, dato: string) => (
    <tr>
      <td style={{ fontWeight: 700, padding: "6px 0", width: "34%" }}>{etiqueta}</td>
      <td style={{ width: "4%" }}>:</td>
      <td style={{ padding: "6px 0" }}>{dato}</td>
    </tr>
  )
  const marcada = (g: Grupo, o: string) => valor.asunto[g].includes(o)
  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo Nº 03" titulo="Formato de solicitud de atención" />

      <p style={{ textAlign: "right", margin: "6px 0 18px" }}><Linea minWidth={110}>{formatearFecha(valor.fecha)}</Linea></p>

      <div style={{ fontWeight: 700, lineHeight: 1.8 }}>
        <p>SEÑOR:</p>
        <p>COORDINADOR DE INFORMÁTICA.</p>
        <p>CORTE SUPERIOR DE JUSTICIA DEL SANTA.</p>
        <p>PRESENTE.-</p>
      </div>

      <p style={{ fontWeight: 700, margin: "16px 0 10px" }}>ASUNTO:</p>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <tbody>
          <tr>
            {(Object.keys(GRUPOS) as Grupo[]).map((g) => (
              <td key={g} style={{ fontWeight: 700, paddingBottom: 6, width: "33%" }}>{GRUPOS[g].titulo.toUpperCase()}</td>
            ))}
          </tr>
          {[0, 1, 2].map((i) => (
            <tr key={i}>
              {(Object.keys(GRUPOS) as Grupo[]).map((g) => (
                <td key={g} style={{ padding: "3px 14px 3px 0" }}>
                  <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    {GRUPOS[g].opciones[i]} <Casilla marcada={marcada(g, GRUPOS[g].opciones[i])} size={16} />
                  </span>
                </td>
              ))}
            </tr>
          ))}
          <tr>
            {(Object.keys(GRUPOS) as Grupo[]).map((g) => (
              <td key={g} style={{ padding: "3px 14px 3px 0" }}>Otros <Linea minWidth={90}>{valor.asunto[`${g}Otro`]}</Linea></td>
            ))}
          </tr>
        </tbody>
      </table>

      <p style={{ fontWeight: 700, margin: "18px 0 4px" }}>REFERENCIA</p>
      <p>Tengo el agrado de dirigirme a usted para <strong>SOLICITARLE</strong> disponer la atención al presente requerimiento al personal que se detalla:</p>

      <table style={{ width: "100%", margin: "14px 0" }}>
        <tbody>
          {fila("Apellidos y Nombres", valor.apellidosNombres)}
          {fila("Documento de Identidad", valor.documentoIdentidad)}
          {fila("Escalafón", valor.escalafon)}
          {fila("Dependencia", valor.dependencia)}
          {fila("Perfil de usuario", valor.perfilUsuario)}
        </tbody>
      </table>

      <p style={{ marginTop: 10 }}>Sin otro particular, me suscribo de usted</p>
      <p>Atentamente.</p>

      <PieOficial meta={formato.meta} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-01-F02",
    revision: "02",
    nombre: "Formato de solicitud de atención",
    anexo: "Anexo 3",
    momentoSugerido: "REGISTRO",
    firmas: [{ rol: "SOLICITANTE", etiqueta: "Solicitante" }],
    cabecera: { ...CABECERA_P_SIS_01, pagina: "8 de 12" },
    pie: "P-SIS-01-F02. Rev. 02",
  },
  schema,
  valoresIniciales: (ctx) => ({
    fecha: ctx.solicitud?.fecha?.slice(0, 10) || hoyISO(ctx.fecha),
    asunto: { sistema: [], sistemaOtro: "", redes: [], redesOtro: "", soporte: [], soporteOtro: "" },
    apellidosNombres: nombreCompleto(ctx.usuario),
    documentoIdentidad: ctx.usuario?.dni ?? "",
    escalafon: ctx.usuario?.escalafon ?? "",
    dependencia: ctx.usuario?.dependencia || ctx.usuario?.area || "",
    perfilUsuario: ctx.usuario?.cargo ?? "",
  }),
  Formulario,
  Documento,
  resumen: (v) => {
    const items = [
      ...v.asunto.sistema, v.asunto.sistemaOtro,
      ...v.asunto.redes, v.asunto.redesOtro,
      ...v.asunto.soporte, v.asunto.soporteOtro,
    ].map((x) => x.trim()).filter(Boolean)
    if (items.length === 0) return {}
    const persona = [v.apellidosNombres, v.documentoIdentidad && `DNI ${v.documentoIdentidad}`, v.dependencia].filter(Boolean).join(" · ")
    return {
      asunto: `Solicitud de atención: ${items.join(", ")}`.slice(0, 250),
      descripcion: `Se solicita: ${items.join(", ")}.${persona ? `\nPersonal a atender: ${persona}.` : ""}${v.perfilUsuario ? `\nPerfil de usuario: ${v.perfilUsuario}.` : ""}`,
    }
  },
})

export default formato
